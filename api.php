<?php
require_once 'config.php';

header('Content-Type: application/json');

if (!isLoggedIn()) {
    echo json_encode(['success' => false, 'message' => 'Not authenticated']);
    exit;
}

$action = $_GET['action'] ?? '';
$user_id = $_SESSION['user_id'];

switch ($action) {
    case 'get_users':
        $search = $_GET['search'] ?? '';
        
        // Get users with unread count, last message time and preview
        $query = "
            SELECT u.id, u.username, u.full_name, u.bio, u.profile_image, 
                   u.is_online, u.last_seen,
                   COUNT(CASE WHEN m.sender_id = u.id AND m.receiver_id = ? AND m.is_read = 0 
                         THEN 1 END) as unread_count,
                   MAX(CASE WHEN m.sender_id = u.id OR m.receiver_id = u.id 
                       THEN m.created_at END) as last_message_time,
                   (SELECT m2.message FROM messages m2 
                    WHERE (m2.sender_id = u.id AND m2.receiver_id = ?) 
                       OR (m2.receiver_id = u.id AND m2.sender_id = ?)
                    ORDER BY m2.created_at DESC LIMIT 1) as last_message,
                   (SELECT COUNT(*) FROM blocked_users 
                    WHERE (blocker_id = ? AND blocked_id = u.id) 
                       OR (blocker_id = u.id AND blocked_id = ?)) as is_blocked
            FROM users u
            LEFT JOIN messages m ON (
                (m.sender_id = u.id AND m.receiver_id = ?)
                OR (m.receiver_id = u.id AND m.sender_id = ?)
            )
            WHERE u.id != ?
              AND NOT EXISTS (
                  SELECT 1 FROM blocked_users 
                  WHERE (blocker_id = ? AND blocked_id = u.id) 
                     OR (blocker_id = u.id AND blocked_id = ?)
              )
        ";
        
        if (!empty($search)) {
            $query .= " AND (u.username LIKE ? OR u.full_name LIKE ?)";
        }
        
        $query .= " GROUP BY u.id ORDER BY last_message_time DESC, u.username ASC";
        
        if (!empty($search)) {
            $stmt = $conn->prepare($query);
            $searchTerm = "%$search%";
            $stmt->bind_param("iiiiiiiiiiss", $user_id, $user_id, $user_id, $user_id, $user_id, $user_id, $user_id, $user_id, $user_id, $user_id, $searchTerm, $searchTerm);
        } else {
            $stmt = $conn->prepare($query);
            $stmt->bind_param("iiiiiiiiii", $user_id, $user_id, $user_id, $user_id, $user_id, $user_id, $user_id, $user_id, $user_id, $user_id);
        }
        
        $stmt->execute();
        $result = $stmt->get_result();
        $users = [];
        
        while ($row = $result->fetch_assoc()) {
            $users[] = $row;
        }
        
        echo json_encode(['success' => true, 'users' => $users]);
        break;
        
    case 'get_messages':
        $other_user_id = $_GET['user_id'] ?? 0;
        
        $stmt = $conn->prepare("
            SELECT m.*, u.username, u.full_name 
            FROM messages m 
            JOIN users u ON m.sender_id = u.id 
            WHERE (m.sender_id = ? AND m.receiver_id = ?) 
               OR (m.sender_id = ? AND m.receiver_id = ?)
            ORDER BY m.created_at ASC
        ");
        $stmt->bind_param("iiii", $user_id, $other_user_id, $other_user_id, $user_id);
        $stmt->execute();
        $result = $stmt->get_result();
        $messages = [];
        
        while ($row = $result->fetch_assoc()) {
            $messages[] = $row;
        }
        
        // Mark messages as read
        $update = $conn->prepare("UPDATE messages SET is_read = 1 WHERE receiver_id = ? AND sender_id = ?");
        $update->bind_param("ii", $user_id, $other_user_id);
        $update->execute();
        
        echo json_encode(['success' => true, 'messages' => $messages]);
        break;
        
    case 'send_message':
        $receiver_id = $_POST['receiver_id'] ?? 0;
        $message = $_POST['message'] ?? '';
        
        if (empty($message)) {
            echo json_encode(['success' => false, 'message' => 'Message cannot be empty']);
            exit;
        }
        
        $stmt = $conn->prepare("INSERT INTO messages (sender_id, receiver_id, message) VALUES (?, ?, ?)");
        $stmt->bind_param("iis", $user_id, $receiver_id, $message);
        
        if ($stmt->execute()) {
            logActivity($conn, $user_id, 'send_message', "Sent message to user ID: $receiver_id");
            echo json_encode(['success' => true, 'message' => 'Message sent']);
        } else {
            echo json_encode(['success' => false, 'message' => 'Failed to send message']);
        }
        break;
        
    case 'update_profile':
        $username = trim($_POST['username'] ?? '');
        $full_name = trim($_POST['full_name'] ?? '');
        $bio = trim($_POST['bio'] ?? '');
        
        if (empty($username) || empty($full_name)) {
            echo json_encode(['success' => false, 'message' => 'Username and full name are required']);
            break;
        }
        
        if (strlen($username) < 3) {
            echo json_encode(['success' => false, 'message' => 'Username must be at least 3 characters']);
            break;
        }
        
        // Check if username is already taken by another user
        $stmt = $conn->prepare("SELECT id FROM users WHERE username = ? AND id != ?");
        $stmt->bind_param("si", $username, $user_id);
        $stmt->execute();
        $result = $stmt->get_result();
        
        if ($result->num_rows > 0) {
            echo json_encode(['success' => false, 'message' => 'Username already taken']);
            break;
        }
        
        // Handle profile picture upload
        $profile_picture = null;
        if (isset($_FILES['profile_picture']) && $_FILES['profile_picture']['error'] === UPLOAD_ERR_OK) {
            $upload_dir = 'uploads/profiles/';
            if (!file_exists($upload_dir)) {
                mkdir($upload_dir, 0777, true);
            }
            
            $file_extension = strtolower(pathinfo($_FILES['profile_picture']['name'], PATHINFO_EXTENSION));
            $allowed_extensions = ['jpg', 'jpeg', 'png', 'gif'];
            
            if (!in_array($file_extension, $allowed_extensions)) {
                echo json_encode(['success' => false, 'message' => 'Invalid image format. Use JPG, PNG or GIF']);
                break;
            }
            
            $new_filename = 'profile_' . $user_id . '_' . time() . '.' . $file_extension;
            $upload_path = $upload_dir . $new_filename;
            
            if (move_uploaded_file($_FILES['profile_picture']['tmp_name'], $upload_path)) {
                $profile_picture = $upload_path;
                
                // Delete old profile picture if exists
                $stmt = $conn->prepare("SELECT profile_image FROM users WHERE id = ?");
                $stmt->bind_param("i", $user_id);
                $stmt->execute();
                $result = $stmt->get_result();
                $old_user = $result->fetch_assoc();
                
                if ($old_user['profile_image'] && file_exists($old_user['profile_image'])) {
                    unlink($old_user['profile_image']);
                }
            }
        }
        
        // Update profile
        if ($profile_picture) {
            $stmt = $conn->prepare("UPDATE users SET username = ?, full_name = ?, bio = ?, profile_image = ? WHERE id = ?");
            $stmt->bind_param("ssssi", $username, $full_name, $bio, $profile_picture, $user_id);
        } else {
            $stmt = $conn->prepare("UPDATE users SET username = ?, full_name = ?, bio = ? WHERE id = ?");
            $stmt->bind_param("sssi", $username, $full_name, $bio, $user_id);
        }
        
        if ($stmt->execute()) {
            logActivity($conn, $user_id, 'update_profile', 'Profile updated');
            echo json_encode(['success' => true, 'message' => 'Profile updated successfully']);
        } else {
            echo json_encode(['success' => false, 'message' => 'Failed to update profile']);
        }
        break;
        
    case 'change_password':
        $current_password = $_POST['current_password'] ?? '';
        $new_password = $_POST['new_password'] ?? '';
        
        if (empty($current_password) || empty($new_password)) {
            echo json_encode(['success' => false, 'message' => 'Both passwords are required']);
            break;
        }
        
        if (strlen($new_password) < 6) {
            echo json_encode(['success' => false, 'message' => 'New password must be at least 6 characters']);
            break;
        }
        
        // Verify current password
        $stmt = $conn->prepare("SELECT password FROM users WHERE id = ?");
        $stmt->bind_param("i", $user_id);
        $stmt->execute();
        $result = $stmt->get_result();
        $user = $result->fetch_assoc();
        
        if (!password_verify($current_password, $user['password'])) {
            echo json_encode(['success' => false, 'message' => 'Current password is incorrect']);
            break;
        }
        
        // Update password
        $hashed_password = password_hash($new_password, PASSWORD_DEFAULT);
        $stmt = $conn->prepare("UPDATE users SET password = ? WHERE id = ?");
        $stmt->bind_param("si", $hashed_password, $user_id);
        
        if ($stmt->execute()) {
            logActivity($conn, $user_id, 'change_password', 'Password changed');
            echo json_encode(['success' => true, 'message' => 'Password changed successfully']);
        } else {
            echo json_encode(['success' => false, 'message' => 'Failed to change password']);
        }
        break;
        
    case 'get_profile':
        $profile_user_id = $_GET['user_id'] ?? $user_id;
        
        $stmt = $conn->prepare("SELECT id, username, full_name, bio, profile_image, is_online, last_seen, created_at FROM users WHERE id = ?");
        $stmt->bind_param("i", $profile_user_id);
        $stmt->execute();
        $result = $stmt->get_result();
        
        if ($user = $result->fetch_assoc()) {
            echo json_encode(['success' => true, 'user' => $user]);
        } else {
            echo json_encode(['success' => false, 'message' => 'User not found']);
        }
        break;
        
    case 'get_new_messages':
        $last_id = $_GET['last_id'] ?? 0;
        
        // Get new messages where current user is receiver
        $stmt = $conn->prepare("
            SELECT m.id, m.sender_id, m.message, m.created_at,
                   u.username as sender_username, u.full_name as sender_name
            FROM messages m
            JOIN users u ON m.sender_id = u.id
            WHERE m.receiver_id = ? AND m.id > ? AND m.is_read = 0
            ORDER BY m.created_at ASC
        ");
        $stmt->bind_param("ii", $user_id, $last_id);
        $stmt->execute();
        $result = $stmt->get_result();
        
        $messages = [];
        while ($row = $result->fetch_assoc()) {
            $messages[] = $row;
        }
        
        echo json_encode(['success' => true, 'messages' => $messages]);
        break;
        
    case 'block_user':
        $blocked_id = $_POST['blocked_id'] ?? 0;
        
        if (!$blocked_id) {
            echo json_encode(['success' => false, 'message' => 'Invalid user ID']);
            break;
        }
        
        // Check if already blocked
        $check = $conn->prepare("SELECT id FROM blocked_users WHERE blocker_id = ? AND blocked_id = ?");
        $check->bind_param("ii", $user_id, $blocked_id);
        $check->execute();
        $result = $check->get_result();
        
        if ($result->num_rows > 0) {
            echo json_encode(['success' => false, 'message' => 'User already blocked']);
            break;
        }
        
        // Block user
        $stmt = $conn->prepare("INSERT INTO blocked_users (blocker_id, blocked_id) VALUES (?, ?)");
        $stmt->bind_param("ii", $user_id, $blocked_id);
        
        if ($stmt->execute()) {
            logActivity($conn, $user_id, 'block_user', "Blocked user ID: $blocked_id");
            echo json_encode(['success' => true, 'message' => 'User blocked successfully']);
        } else {
            echo json_encode(['success' => false, 'message' => 'Failed to block user']);
        }
        break;
        
    case 'unblock_user':
        $blocked_id = $_POST['blocked_id'] ?? 0;
        
        if (!$blocked_id) {
            echo json_encode(['success' => false, 'message' => 'Invalid user ID']);
            break;
        }
        
        $stmt = $conn->prepare("DELETE FROM blocked_users WHERE blocker_id = ? AND blocked_id = ?");
        $stmt->bind_param("ii", $user_id, $blocked_id);
        
        if ($stmt->execute()) {
            logActivity($conn, $user_id, 'unblock_user', "Unblocked user ID: $blocked_id");
            echo json_encode(['success' => true, 'message' => 'User unblocked successfully']);
        } else {
            echo json_encode(['success' => false, 'message' => 'Failed to unblock user']);
        }
        break;
        
    case 'check_blocked':
        $other_user_id = $_GET['user_id'] ?? 0;
        
        $stmt = $conn->prepare("SELECT id FROM blocked_users WHERE (blocker_id = ? AND blocked_id = ?) OR (blocker_id = ? AND blocked_id = ?)");
        $stmt->bind_param("iiii", $user_id, $other_user_id, $other_user_id, $user_id);
        $stmt->execute();
        $result = $stmt->get_result();
        
        echo json_encode(['success' => true, 'is_blocked' => $result->num_rows > 0]);
        break;
        
    case 'request_account_deletion':
        $username = trim($_POST['username'] ?? '');
        $password = $_POST['password'] ?? '';
        $reason = trim($_POST['reason'] ?? '');
        
        if (empty($username) || empty($password)) {
            echo json_encode(['success' => false, 'message' => 'Username and password are required']);
            break;
        }
        
        // Verify it's the current user
        $stmt = $conn->prepare("SELECT id, username, password FROM users WHERE id = ?");
        $stmt->bind_param("i", $user_id);
        $stmt->execute();
        $result = $stmt->get_result();
        $user = $result->fetch_assoc();
        
        if (!$user) {
            echo json_encode(['success' => false, 'message' => 'User not found']);
            break;
        }
        
        // Verify username matches
        if ($user['username'] !== $username) {
            echo json_encode(['success' => false, 'message' => 'Username does not match']);
            break;
        }
        
        // Verify password
        if (!password_verify($password, $user['password'])) {
            echo json_encode(['success' => false, 'message' => 'Incorrect password']);
            break;
        }
        
        // Check if already has pending request
        $stmt = $conn->prepare("SELECT id FROM deletion_requests WHERE user_id = ? AND status = 'pending'");
        $stmt->bind_param("i", $user_id);
        $stmt->execute();
        $result = $stmt->get_result();
        
        if ($result->num_rows > 0) {
            echo json_encode(['success' => false, 'message' => 'You already have a pending deletion request']);
            break;
        }
        
        // Create deletion request
        $stmt = $conn->prepare("INSERT INTO deletion_requests (user_id, username, reason, password_verified) VALUES (?, ?, ?, 1)");
        $stmt->bind_param("iss", $user_id, $username, $reason);
        
        if ($stmt->execute()) {
            logActivity($conn, $user_id, 'request_account_deletion', 'Requested account deletion');
            echo json_encode(['success' => true, 'message' => 'Deletion request submitted successfully']);
        } else {
            echo json_encode(['success' => false, 'message' => 'Failed to submit request']);
        }
        break;
        
    default:
        echo json_encode(['success' => false, 'message' => 'Invalid action']);
}
?>
