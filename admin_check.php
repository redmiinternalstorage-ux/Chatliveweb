<?php
// Admin access check - Include this at the top of admin.html
session_start();

// Check if user is logged in
if (!isset($_SESSION['logged_in']) || $_SESSION['logged_in'] !== true) {
    // Not logged in - redirect to login
    header('Location: index.php');
    exit;
}

// Check if user is admin
if (!isset($_SESSION['is_admin']) || $_SESSION['is_admin'] != 1) {
    // Not admin - show error and redirect
    echo '<!DOCTYPE html>
    <html>
    <head>
        <title>Access Denied</title>
        <style>
            body {
                font-family: Arial, sans-serif;
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                display: flex;
                align-items: center;
                justify-content: center;
                min-height: 100vh;
                margin: 0;
            }
            .error-box {
                background: white;
                padding: 40px;
                border-radius: 15px;
                text-align: center;
                box-shadow: 0 10px 40px rgba(0,0,0,0.3);
                max-width: 500px;
            }
            h1 { color: #dc3545; font-size: 48px; margin: 0 0 20px 0; }
            h2 { color: #333; margin: 0 0 20px 0; }
            p { color: #666; margin: 0 0 30px 0; line-height: 1.6; }
            .btn {
                display: inline-block;
                padding: 12px 30px;
                background: #667eea;
                color: white;
                text-decoration: none;
                border-radius: 8px;
                font-weight: bold;
            }
            .btn:hover { background: #5568d3; }
        </style>
    </head>
    <body>
        <div class="error-box">
            <h1>🚫</h1>
            <h2>Access Denied</h2>
            <p><strong>You do not have permission to access the Admin Panel.</strong></p>
            <p>Only administrators can access this area. Regular users cannot view or use admin features.</p>
            <p>If you believe this is an error, please contact the administrator.</p>
            <a href="chat.html" class="btn">Go to Chat</a>
        </div>
    </body>
    </html>';
    exit;
}

// User is admin - allow access
?>
