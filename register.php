<?php
error_reporting(E_ALL);
ini_set('display_errors', 0);

require_once 'config.php';

header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $username = trim($_POST['username'] ?? '');
    $password = trim($_POST['password'] ?? '');
    $full_name = trim($_POST['full_name'] ?? '');
    $bio = trim($_POST['bio'] ?? '');
    
    // Validation
    if (empty($username) || empty($password) || empty($full_name)) {
        echo json_encode(['success' => false, 'message' => 'Username, password, and full name are required']);
        exit;
    }
    
    if (strlen($username) < 3 || strlen($username) > 50) {
        echo json_encode(['success' => false, 'message' => 'Username must be 3-50 characters']);
        exit;
    }
    
    if (strlen($password) < 6) {
        echo json_encode(['success' => false, 'message' => 'Password must be at least 6 characters']);
        exit;
    }
    
    if (!preg_match('/^[a-zA-Z0-9_]+$/', $username)) {
        echo json_encode(['success' => false, 'message' => 'Username can only contain letters, numbers, and underscores']);
        exit;
    }
    
    // Check if username already exists
    $stmt = $conn->prepare("SELECT id FROM users WHERE username = ?");
    $stmt->bind_param("s", $username);
    $stmt->execute();
    $result = $stmt->get_result();
    
    if ($result->num_rows > 0) {
        echo json_encode(['success' => false, 'message' => 'Username already taken']);
        $stmt->close();
        exit;
    }
    $stmt->close();
    
    // Hash password
    $hashed_password = password_hash($password, PASSWORD_DEFAULT);
    
    // Insert new user
    $stmt = $conn->prepare("INSERT INTO users (username, password, full_name, bio, is_admin) VALUES (?, ?, ?, ?, 0)");
    $stmt->bind_param("ssss", $username, $hashed_password, $full_name, $bio);
    
    if ($stmt->execute()) {
        $user_id = $conn->insert_id;
        
        // Log activity
        logActivity($conn, $user_id, 'register', 'New user registered');
        
        // Send automatic welcome message from admin
        $admin_id = 1; // Admin user ID (usually 1)
        $welcome_message = "Welcome to SecureChat, $full_name! 🎉\n\nThank you for joining our secure messaging platform. We're excited to have you here!\n\nHere are some tips to get started:\n• Update your profile with a picture\n• Start chatting with other users\n• Your privacy is our priority\n\nIf you have any questions, feel free to reach out.\n\nHappy chatting! 💬\n- Admin Team";
        
        $msg_stmt = $conn->prepare("INSERT INTO messages (sender_id, receiver_id, message) VALUES (?, ?, ?)");
        $msg_stmt->bind_param("iis", $admin_id, $user_id, $welcome_message);
        $msg_stmt->execute();
        $msg_stmt->close();
        
        echo json_encode([
            'success' => true,
            'message' => 'Account created successfully',
            'user_id' => $user_id
        ]);
    } else {
        echo json_encode(['success' => false, 'message' => 'Failed to create account: ' . $stmt->error]);
    }
    
    $stmt->close();
} else {
    echo json_encode(['success' => false, 'message' => 'Invalid request method']);
}
?>
