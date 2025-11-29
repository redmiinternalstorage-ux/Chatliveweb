<!DOCTYPE html>
<html>
<head>
    <title>Direct Login Test</title>
    <style>
        body { font-family: Arial; padding: 20px; background: #f0f0f0; }
        .container { max-width: 500px; margin: 0 auto; background: white; padding: 30px; border-radius: 10px; }
        input { width: 100%; padding: 10px; margin: 10px 0; border: 1px solid #ddd; border-radius: 5px; box-sizing: border-box; }
        button { width: 100%; padding: 12px; background: #007bff; color: white; border: none; border-radius: 5px; cursor: pointer; font-size: 16px; }
        button:hover { background: #0056b3; }
        .result { margin-top: 20px; padding: 15px; border-radius: 5px; }
        .success { background: #d4edda; color: #155724; border: 1px solid #c3e6cb; }
        .error { background: #f8d7da; color: #721c24; border: 1px solid #f5c6cb; }
        pre { background: #f4f4f4; padding: 10px; border-radius: 5px; overflow-x: auto; }
    </style>
</head>
<body>
    <div class="container">
        <h2>🔐 Direct Login Test</h2>
        <form method="POST">
            <input type="text" name="username" placeholder="Username" value="admin" required>
            <input type="text" name="password" placeholder="Password" value="123456" required>
            <button type="submit">Test Login</button>
        </form>

        <?php
        if ($_SERVER['REQUEST_METHOD'] === 'POST') {
            $username = $_POST['username'];
            $password = $_POST['password'];
            
            echo "<div class='result'>";
            echo "<h3>Test Results:</h3>";
            
            // Connect to database
            $conn = new mysqli('localhost', 'root', '', 'chat_system');
            
            if ($conn->connect_error) {
                echo "<div class='error'>❌ Database connection failed: " . $conn->connect_error . "</div>";
                exit;
            }
            
            echo "<p>✓ Database connected</p>";
            
            // Get user from database
            $stmt = $conn->prepare("SELECT id, username, password, is_admin FROM users WHERE username = ?");
            $stmt->bind_param("s", $username);
            $stmt->execute();
            $result = $stmt->get_result();
            
            if ($result->num_rows === 0) {
                echo "<div class='error'>❌ User '$username' not found in database!</div>";
                echo "<p><strong>Creating admin user now...</strong></p>";
                
                // Create admin user
                $hash = password_hash($password, PASSWORD_DEFAULT);
                $insert = $conn->prepare("INSERT INTO users (username, password, full_name, is_admin) VALUES (?, ?, 'Administrator', 1)");
                $insert->bind_param("ss", $username, $hash);
                
                if ($insert->execute()) {
                    echo "<div class='success'>✓ Admin user created successfully!</div>";
                    echo "<p><strong>Now try logging in again with:</strong></p>";
                    echo "<pre>Username: admin\nPassword: 123456</pre>";
                } else {
                    echo "<div class='error'>❌ Failed to create admin: " . $conn->error . "</div>";
                }
                $insert->close();
            } else {
                $user = $result->fetch_assoc();
                echo "<p>✓ User found: " . $user['username'] . "</p>";
                echo "<p>✓ User ID: " . $user['id'] . "</p>";
                echo "<p>✓ Is Admin: " . ($user['is_admin'] ? 'Yes' : 'No') . "</p>";
                
                // Test password
                echo "<p><strong>Testing password...</strong></p>";
                
                if (password_verify($password, $user['password'])) {
                    echo "<div class='success'>";
                    echo "<h3>✓ LOGIN SUCCESSFUL!</h3>";
                    echo "<p>Password is correct!</p>";
                    echo "<p>User ID: " . $user['id'] . "</p>";
                    echo "<p>Username: " . $user['username'] . "</p>";
                    echo "<p>Is Admin: " . ($user['is_admin'] ? 'Yes' : 'No') . "</p>";
                    
                    // Start session and set variables
                    session_start();
                    $_SESSION['user_id'] = $user['id'];
                    $_SESSION['username'] = $user['username'];
                    $_SESSION['is_admin'] = $user['is_admin'];
                    $_SESSION['logged_in'] = true;
                    
                    echo "<p><strong>Session created!</strong></p>";
                    echo "<p><a href='admin.html' style='color: #007bff; font-weight: bold;'>→ Go to Admin Panel</a></p>";
                    echo "</div>";
                } else {
                    echo "<div class='error'>";
                    echo "<h3>❌ PASSWORD INCORRECT!</h3>";
                    echo "<p>The password you entered does not match.</p>";
                    echo "<p><strong>Fixing password now...</strong></p>";
                    
                    // Fix the password
                    $new_hash = password_hash($password, PASSWORD_DEFAULT);
                    $update = $conn->prepare("UPDATE users SET password = ? WHERE username = ?");
                    $update->bind_param("ss", $new_hash, $username);
                    
                    if ($update->execute()) {
                        echo "<p>✓ Password updated successfully!</p>";
                        echo "<p><strong>Try logging in again now!</strong></p>";
                        echo "<pre>Username: admin\nPassword: 123456</pre>";
                    } else {
                        echo "<p>❌ Failed to update password: " . $conn->error . "</p>";
                    }
                    $update->close();
                    echo "</div>";
                }
            }
            
            $stmt->close();
            $conn->close();
            echo "</div>";
        }
        ?>
    </div>
</body>
</html>
