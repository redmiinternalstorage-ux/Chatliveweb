<?php
require_once 'config.php';

header('Content-Type: application/json');

if (!isLoggedIn() || !isAdmin($conn, $_SESSION['user_id'])) {
    echo json_encode(['success' => false, 'message' => 'Access denied']);
    exit;
}

$action = $_GET['action'] ?? '';

switch ($action) {
    case 'get_all_users':
        $stmt = $conn->query("SELECT id, username, full_name, is_online, last_seen, created_at FROM users ORDER BY created_at DESC");
        $users = [];
        
        while ($row = $stmt->fetch_assoc()) {
            $users[] = $row;
        }
        
        echo json_encode(['success' => true, 'users' => $users]);
        break;
        
    case 'get_all_messages':
        $stmt = $conn->query("
            SELECT m.*, 
                   s.username as sender_username, 
                   r.username as receiver_username 
            FROM messages m 
            JOIN users s ON m.sender_id = s.id 
            JOIN users r ON m.receiver_id = r.id 
            ORDER BY m.created_at DESC 
            LIMIT 500
        ");
        $messages = [];
        
        while ($row = $stmt->fetch_assoc()) {
            $messages[] = $row;
        }
        
        echo json_encode(['success' => true, 'messages' => $messages]);
        break;
        
    case 'get_activity_logs':
        $stmt = $conn->query("
            SELECT a.*, u.username 
            FROM activity_logs a 
            JOIN users u ON a.user_id = u.id 
            ORDER BY a.created_at DESC 
            LIMIT 500
        ");
        $logs = [];
        
        while ($row = $stmt->fetch_assoc()) {
            $logs[] = $row;
        }
        
        echo json_encode(['success' => true, 'logs' => $logs]);
        break;
        
    case 'get_stats':
        $total_users = $conn->query("SELECT COUNT(*) as count FROM users")->fetch_assoc()['count'];
        $online_users = $conn->query("SELECT COUNT(*) as count FROM users WHERE is_online = 1")->fetch_assoc()['count'];
        $total_messages = $conn->query("SELECT COUNT(*) as count FROM messages")->fetch_assoc()['count'];
        $today_messages = $conn->query("SELECT COUNT(*) as count FROM messages WHERE DATE(created_at) = CURDATE()")->fetch_assoc()['count'];
        
        echo json_encode([
            'success' => true,
            'stats' => [
                'total_users' => $total_users,
                'online_users' => $online_users,
                'total_messages' => $total_messages,
                'today_messages' => $today_messages
            ]
        ]);
        break;
        
    case 'delete_user':
        $delete_user_id = $_POST['user_id'] ?? 0;
        
        if ($delete_user_id == $_SESSION['user_id']) {
            echo json_encode(['success' => false, 'message' => 'Cannot delete yourself']);
            exit;
        }
        
        $stmt = $conn->prepare("DELETE FROM users WHERE id = ?");
        $stmt->bind_param("i", $delete_user_id);
        
        if ($stmt->execute()) {
            echo json_encode(['success' => true, 'message' => 'User deleted']);
        } else {
            echo json_encode(['success' => false, 'message' => 'Failed to delete user']);
        }
        break;
        
    case 'change_admin_password':
        $current_password = $_POST['current_password'] ?? '';
        $new_password = $_POST['new_password'] ?? '';
        
        if (empty($current_password) || empty($new_password)) {
            echo json_encode(['success' => false, 'message' => 'Both passwords are required']);
            exit;
        }
        
        if (strlen($new_password) < 6) {
            echo json_encode(['success' => false, 'message' => 'New password must be at least 6 characters']);
            exit;
        }
        
        // Verify current password
        $stmt = $conn->prepare("SELECT password FROM users WHERE id = ?");
        $stmt->bind_param("i", $_SESSION['user_id']);
        $stmt->execute();
        $result = $stmt->get_result();
        $user = $result->fetch_assoc();
        
        if (!password_verify($current_password, $user['password'])) {
            echo json_encode(['success' => false, 'message' => 'Current password is incorrect']);
            exit;
        }
        
        // Update password
        $hashed_password = password_hash($new_password, PASSWORD_DEFAULT);
        $stmt = $conn->prepare("UPDATE users SET password = ? WHERE id = ?");
        $stmt->bind_param("si", $hashed_password, $_SESSION['user_id']);
        
        if ($stmt->execute()) {
            // Log activity
            logActivity($conn, $_SESSION['user_id'], 'change_admin_password', 'Admin password changed');
            echo json_encode(['success' => true, 'message' => 'Password changed successfully']);
        } else {
            echo json_encode(['success' => false, 'message' => 'Failed to change password']);
        }
        break;
        
    default:
        echo json_encode(['success' => false, 'message' => 'Invalid action']);
        break;
        
    case 'get_deletion_requests':
        $stmt = $conn->query("
            SELECT dr.*, u.username 
            FROM deletion_requests dr
            LEFT JOIN users u ON dr.user_id = u.id
            ORDER BY 
                CASE dr.status 
                    WHEN 'pending' THEN 1 
                    WHEN 'approved' THEN 2 
                    WHEN 'rejected' THEN 3 
                END,
                dr.requested_at DESC
        ");
        $requests = [];
        
        while ($row = $stmt->fetch_assoc()) {
            $requests[] = $row;
        }
        
        echo json_encode(['success' => true, 'requests' => $requests]);
        break;
        
    case 'approve_deletion':
        $request_id = $_POST['request_id'] ?? 0;
        $user_id = $_POST['user_id'] ?? 0;
        
        if (!$request_id || !$user_id) {
            echo json_encode(['success' => false, 'message' => 'Invalid parameters']);
            break;
        }
        
        // Start transaction
        $conn->begin_transaction();
        
        try {
            // Update request status
            $stmt = $conn->prepare("UPDATE deletion_requests SET status = 'approved', processed_at = NOW(), processed_by = ? WHERE id = ?");
            $admin_id = $_SESSION['user_id'];
            $stmt->bind_param("ii", $admin_id, $request_id);
            $stmt->execute();
            
            // Get username before deletion
            $stmt = $conn->prepare("SELECT username FROM users WHERE id = ?");
            $stmt->bind_param("i", $user_id);
            $stmt->execute();
            $result = $stmt->get_result();
            $user = $result->fetch_assoc();
            $username = $user['username'] ?? 'Unknown';
            
            // Delete user (CASCADE will delete messages and activity logs)
            $stmt = $conn->prepare("DELETE FROM users WHERE id = ?");
            $stmt->bind_param("i", $user_id);
            $stmt->execute();
            
            // Log admin action
            logActivity($conn, $admin_id, 'approve_account_deletion', "Approved and deleted account: $username (ID: $user_id)");
            
            $conn->commit();
            echo json_encode(['success' => true, 'message' => 'Account deleted successfully']);
        } catch (Exception $e) {
            $conn->rollback();
            echo json_encode(['success' => false, 'message' => 'Error deleting account: ' . $e->getMessage()]);
        }
        break;
        
    case 'reject_deletion':
        $request_id = $_POST['request_id'] ?? 0;
        
        if (!$request_id) {
            echo json_encode(['success' => false, 'message' => 'Invalid request ID']);
            break;
        }
        
        $stmt = $conn->prepare("UPDATE deletion_requests SET status = 'rejected', processed_at = NOW(), processed_by = ? WHERE id = ?");
        $admin_id = $_SESSION['user_id'];
        $stmt->bind_param("ii", $admin_id, $request_id);
        
        if ($stmt->execute()) {
            logActivity($conn, $admin_id, 'reject_account_deletion', "Rejected deletion request ID: $request_id");
            echo json_encode(['success' => true, 'message' => 'Request rejected']);
        } else {
            echo json_encode(['success' => false, 'message' => 'Failed to reject request']);
        }
        break;
        
    case 'send_broadcast':
        $message = trim($_POST['message'] ?? '');
        
        if (empty($message)) {
            echo json_encode(['success' => false, 'message' => 'Message cannot be empty']);
            break;
        }
        
        $admin_id = $_SESSION['user_id'];
        
        // Get all users except admin
        $stmt = $conn->query("SELECT id FROM users WHERE id != $admin_id");
        $user_ids = [];
        
        while ($row = $stmt->fetch_assoc()) {
            $user_ids[] = $row['id'];
        }
        
        if (empty($user_ids)) {
            echo json_encode(['success' => false, 'message' => 'No users to send broadcast to']);
            break;
        }
        
        // Prepare broadcast message with special marker
        $broadcast_message = "📢 ADMIN BROADCAST: " . $message;
        
        // Insert message for each user
        $stmt = $conn->prepare("INSERT INTO messages (sender_id, receiver_id, message, message_type) VALUES (?, ?, ?, 'text')");
        $success_count = 0;
        
        foreach ($user_ids as $user_id) {
            $stmt->bind_param("iis", $admin_id, $user_id, $broadcast_message);
            if ($stmt->execute()) {
                $success_count++;
            }
        }
        
        $stmt->close();
        
        // Log activity
        logActivity($conn, $admin_id, 'send_broadcast', "Broadcast sent to $success_count users: " . substr($message, 0, 50));
        
        echo json_encode([
            'success' => true, 
            'message' => "Broadcast sent to $success_count users",
            'count' => $success_count
        ]);
        break;
        
    case 'get_broadcast_history':
        $admin_id = $_SESSION['user_id'];
        
        // Get recent broadcast messages
        $stmt = $conn->prepare("
            SELECT m.message, m.created_at, COUNT(DISTINCT m.receiver_id) as recipient_count
            FROM messages m
            WHERE m.sender_id = ? AND m.message LIKE '📢 ADMIN BROADCAST:%'
            GROUP BY DATE(m.created_at), m.message
            ORDER BY m.created_at DESC
            LIMIT 20
        ");
        $stmt->bind_param("i", $admin_id);
        $stmt->execute();
        $result = $stmt->get_result();
        
        $broadcasts = [];
        while ($row = $stmt->fetch_assoc()) {
            // Remove the broadcast prefix for display
            $row['message'] = str_replace('📢 ADMIN BROADCAST: ', '', $row['message']);
            $broadcasts[] = $row;
        }
        
        echo json_encode(['success' => true, 'broadcasts' => $broadcasts]);
        break;
}
?>
