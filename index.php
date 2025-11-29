<?php
session_start();

// Check if database is setup
$db_setup = false;
$conn = @new mysqli('localhost', 'root', '', 'chat_system');

if (!$conn->connect_error) {
    // Check if users table exists and has data
    $result = @$conn->query("SELECT COUNT(*) as count FROM users");
    if ($result && $result->fetch_assoc()['count'] > 0) {
        $db_setup = true;
    }
    $conn->close();
}

// If not setup, redirect to auto_login
if (!$db_setup && !isset($_GET['skip_setup'])) {
    header('Location: auto_login.php');
    exit;
}

// If already logged in, go to chat
if (isset($_SESSION['logged_in']) && $_SESSION['logged_in'] === true) {
    header('Location: chat.html');
    exit;
}

// Otherwise show login page
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Chat System - Login</title>
    <link rel="stylesheet" href="style.css">
</head>
<body class="login-page">
    <div class="login-container">
        <div class="login-box">
            <h1>💬 Chat System</h1>
            <p class="subtitle">Connect with others instantly</p>
            
            <form id="loginForm">
                <div class="form-group">
                    <input type="text" id="username" placeholder="Username" required autofocus>
                </div>
                <div class="form-group">
                    <input type="password" id="password" placeholder="Password" required>
                </div>
                <button type="submit" class="btn btn-primary">Login</button>
            </form>
            
            <div id="loginMessage" class="message"></div>
            
            <div class="demo-accounts">
                <p><strong>Demo Accounts:</strong></p>
                <p>Admin: <code>admin / admin.123</code></p>
                <p>Users: <code>john_doe / user123</code>, <code>jane_smith / user123</code></p>
            </div>
            
            <div style="margin-top: 20px; text-align: center;">
                <p style="margin-bottom: 10px;">Don't have an account?</p>
                <a href="register.html" class="btn btn-secondary">Create New Account</a>
            </div>
        </div>
    </div>
    
    <script src="login.js"></script>
</body>
</html>
