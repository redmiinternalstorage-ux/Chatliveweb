<?php
require_once 'config.php';

if (isLoggedIn()) {
    $user_id = $_SESSION['user_id'];
    
    // Update online status
    $stmt = $conn->prepare("UPDATE users SET is_online = 0, last_seen = NOW() WHERE id = ?");
    $stmt->bind_param("i", $user_id);
    $stmt->execute();
    
    logActivity($conn, $user_id, 'logout', 'User logged out');
    
    session_destroy();
    echo json_encode(['success' => true, 'message' => 'Logged out successfully']);
} else {
    echo json_encode(['success' => false, 'message' => 'Not logged in']);
}
?>
