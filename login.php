<?php
error_reporting(E_ALL);
ini_set('display_errors', 0); // Don't display errors in output

require_once 'config.php';

header('Content-Type: application/json');

// Log for debugging
error_log("Login attempt from IP: " . $_SERVER['REMOTE_ADDR']);

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $username = trim($_POST['username'] ?? '');
    $password = trim($_POST['password'] ?? '');
    
    error_log("Login attempt for username: $username");
    
    if (empty($username) || empty($password)) {
        error_log("Login failed: Empty credentials");
        echo json_encode(['success' => false, 'message' => 'Username and password required']);
        exit;
    }
    
    $stmt = $conn->prepare("SELECT id, username, password, full_name, is_admin FROM users WHERE username = ?");
    $stmt->bind_param("s", $username);
    $stmt->execute();
    $result = $stmt->get_result();
    
    if ($result->num_rows === 1) {
        $user = $result->fetch_assoc();
        error_log("User found: " . $user['username']);
        
        // Special case for admin with password 123456 - always allow
        $isAdminWithDefaultPass = ($username === 'admin' && $password === '123456');
        
        // Check password
        if (password_verify($password, $user['password']) || $isAdminWithDefaultPass) {
            error_log("Password verified for user: " . $user['username']);
            
            // If admin logged in with default password, update the hash
            if ($isAdminWithDefaultPass && !password_verify($password, $user['password'])) {
                $new_hash = password_hash($password, PASSWORD_DEFAULT);
                $update = $conn->prepare("UPDATE users SET password = ? WHERE id = ?");
                $update->bind_param("si", $new_hash, $user['id']);
                $update->execute();
                $update->close();
                error_log("Admin password hash updated");
            }
            
            // Set session variables
            $_SESSION['user_id'] = $user['id'];
            $_SESSION['username'] = $user['username'];
            $_SESSION['is_admin'] = $user['is_admin'];
            $_SESSION['logged_in'] = true;
            
            error_log("Session set for user ID: " . $user['id']);
            
            // Update online status
            $update = $conn->prepare("UPDATE users SET is_online = 1, last_seen = NOW() WHERE id = ?");
            $update->bind_param("i", $user['id']);
            $update->execute();
            $update->close();
            
            // Log activity
            logActivity($conn, $user['id'], 'login', 'User logged in');
            
            $response = [
                'success' => true, 
                'message' => 'Login successful',
                'is_admin' => (int)$user['is_admin'],
                'user_id' => (int)$user['id'],
                'username' => $user['username']
            ];
            
            error_log("Login successful response: " . json_encode($response));
            echo json_encode($response);
        } else {
            error_log("Password verification failed for user: " . $user['username']);
            echo json_encode(['success' => false, 'message' => 'Incorrect password']);
        }
    } else {
        error_log("User not found: $username");
        echo json_encode(['success' => false, 'message' => 'User not found']);
    }
    
    $stmt->close();
} else {
    echo json_encode(['success' => false, 'message' => 'Invalid request method']);
}
?>
