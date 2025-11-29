<!DOCTYPE html>
<html>
<head>
    <title>Admin Password Fix</title>
    <style>
        body { font-family: Arial; padding: 20px; background: #f5f5f5; }
        .container { max-width: 600px; margin: 0 auto; background: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
        h1 { color: #333; }
        .success { color: green; padding: 10px; background: #d4edda; border: 1px solid #c3e6cb; border-radius: 5px; margin: 10px 0; }
        .error { color: red; padding: 10px; background: #f8d7da; border: 1px solid #f5c6cb; border-radius: 5px; margin: 10px 0; }
        .info { color: #004085; padding: 10px; background: #cce5ff; border: 1px solid #b8daff; border-radius: 5px; margin: 10px 0; }
        .credentials { background: #fff3cd; padding: 15px; border-radius: 5px; margin: 20px 0; border: 2px solid #ffc107; }
        .credentials h3 { margin-top: 0; color: #856404; }
        .btn { display: inline-block; padding: 10px 20px; background: #007bff; color: white; text-decoration: none; border-radius: 5px; margin-top: 10px; }
        .btn:hover { background: #0056b3; }
        code { background: #f4f4f4; padding: 2px 6px; border-radius: 3px; }
    </style>
</head>
<body>
    <div class="container">
        <h1>🔧 Admin Password Fix Tool</h1>
        
        <?php
        // Database configuration
        $db_host = 'localhost';
        $db_user = 'root';
        $db_pass = '';
        $db_name = 'chat_system';

        // Admin credentials
        $admin_username = 'admin';
        $admin_password = '123456';
        $admin_fullname = 'Administrator';

        echo "<div class='info'><strong>Step 1:</strong> Connecting to database...</div>";

        // Create connection
        $conn = new mysqli($db_host, $db_user, $db_pass, $db_name);

        if ($conn->connect_error) {
            echo "<div class='error'><strong>❌ Database Connection Failed!</strong><br>";
            echo "Error: " . $conn->connect_error . "<br>";
            echo "Please check your database settings in config.php</div>";
            exit;
        }

        echo "<div class='success'>✓ Database connected successfully!</div>";

        // Generate password hash
        echo "<div class='info'><strong>Step 2:</strong> Generating secure password hash...</div>";
        $password_hash = password_hash($admin_password, PASSWORD_DEFAULT);
        echo "<div class='success'>✓ Password hash generated!</div>";

        // Check if admin exists
        echo "<div class='info'><strong>Step 3:</strong> Checking for existing admin account...</div>";
        $check = $conn->prepare("SELECT id, username FROM users WHERE username = ?");
        $check->bind_param("s", $admin_username);
        $check->execute();
        $result = $check->get_result();

        if ($result->num_rows > 0) {
            // Update existing admin
            echo "<div class='info'>Admin user found. Updating password...</div>";
            
            // First delete the old admin
            $delete = $conn->prepare("DELETE FROM users WHERE username = ?");
            $delete->bind_param("s", $admin_username);
            $delete->execute();
            $delete->close();
            
            // Now insert fresh admin
            $stmt = $conn->prepare("INSERT INTO users (username, password, full_name, is_admin, is_online) VALUES (?, ?, ?, 1, 0)");
            $stmt->bind_param("sss", $admin_username, $password_hash, $admin_fullname);
            
            if ($stmt->execute()) {
                echo "<div class='success'><strong>✓ Admin account updated successfully!</strong></div>";
                $admin_id = $stmt->insert_id;
            } else {
                echo "<div class='error'>❌ Error updating admin: " . $conn->error . "</div>";
                exit;
            }
            $stmt->close();
        } else {
            // Create new admin
            echo "<div class='info'>No admin found. Creating new admin account...</div>";
            $stmt = $conn->prepare("INSERT INTO users (username, password, full_name, is_admin, is_online) VALUES (?, ?, ?, 1, 0)");
            $stmt->bind_param("sss", $admin_username, $password_hash, $admin_fullname);
            
            if ($stmt->execute()) {
                echo "<div class='success'><strong>✓ Admin account created successfully!</strong></div>";
                $admin_id = $stmt->insert_id;
            } else {
                echo "<div class='error'>❌ Error creating admin: " . $conn->error . "</div>";
                exit;
            }
            $stmt->close();
        }

        // Verify the password works
        echo "<div class='info'><strong>Step 4:</strong> Verifying password...</div>";
        $verify = $conn->prepare("SELECT password FROM users WHERE username = ?");
        $verify->bind_param("s", $admin_username);
        $verify->execute();
        $verify_result = $verify->get_result();
        $verify_user = $verify_result->fetch_assoc();
        
        if (password_verify($admin_password, $verify_user['password'])) {
            echo "<div class='success'><strong>✓ Password verification successful!</strong></div>";
        } else {
            echo "<div class='error'><strong>❌ Password verification failed!</strong> Something went wrong.</div>";
        }
        $verify->close();

        $conn->close();
        ?>

        <div class="credentials">
            <h3>🎉 Admin Login Credentials</h3>
            <p><strong>Username:</strong> <code>admin</code></p>
            <p><strong>Password:</strong> <code>123456</code></p>
            <p style="margin-top: 15px; font-size: 14px; color: #856404;">
                ⚠️ <strong>Important:</strong> Use these exact credentials to login. Password is case-sensitive.
            </p>
        </div>

        <div style="text-align: center; margin-top: 20px;">
            <a href="index.html" class="btn">Go to Login Page</a>
        </div>

        <div class="info" style="margin-top: 20px;">
            <strong>📝 Note:</strong> If you still face login issues:
            <ol style="margin: 10px 0;">
                <li>Clear your browser cache and cookies</li>
                <li>Try in incognito/private mode</li>
                <li>Make sure you're using username: <code>admin</code> and password: <code>123456</code></li>
                <li>Check browser console (F12) for any JavaScript errors</li>
            </ol>
        </div>
    </div>
</body>
</html>
