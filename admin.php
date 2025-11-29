<?php require_once 'admin_check.php'; ?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Admin Panel - Chat System</title>
    <link rel="stylesheet" href="style.css">
</head>
<body>
    <div class="admin-container">
        <div class="admin-header">
            <h1>🛡️ Admin Panel</h1>
            <div>
                <button id="backToChatBtn" class="btn btn-secondary">Back to Chat</button>
                <button id="logoutBtn" class="btn btn-danger">Logout</button>
            </div>
        </div>
        
        <!-- Stats Dashboard -->
        <div class="stats-grid">
            <div class="stat-card">
                <h3>Total Users</h3>
                <p id="totalUsers" class="stat-number">0</p>
            </div>
            <div class="stat-card">
                <h3>Online Users</h3>
                <p id="onlineUsers" class="stat-number">0</p>
            </div>
            <div class="stat-card">
                <h3>Total Messages</h3>
                <p id="totalMessages" class="stat-number">0</p>
            </div>
            <div class="stat-card">
                <h3>Today's Messages</h3>
                <p id="todayMessages" class="stat-number">0</p>
            </div>
        </div>
        
        <!-- Tabs -->
        <div class="tabs">
            <button class="tab-btn active" data-tab="users">Users</button>
            <button class="tab-btn" data-tab="messages">All Messages</button>
            <button class="tab-btn" data-tab="activity">Activity Logs</button>
            <button class="tab-btn" data-tab="settings">Settings</button>
        </div>
        
        <!-- Tab Content -->
        <div class="tab-content">
            <!-- Users Tab -->
            <div id="usersTab" class="tab-pane active">
                <h2>All Users</h2>
                <div class="table-container">
                    <table id="usersTable">
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Username</th>
                                <th>Full Name</th>
                                <th>Status</th>
                                <th>Last Seen</th>
                                <th>Joined</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody></tbody>
                    </table>
                </div>
            </div>
            
            <!-- Messages Tab -->
            <div id="messagesTab" class="tab-pane">
                <h2>All Messages</h2>
                <div class="table-container">
                    <table id="messagesTable">
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>From</th>
                                <th>To</th>
                                <th>Message</th>
                                <th>Time</th>
                                <th>Read</th>
                            </tr>
                        </thead>
                        <tbody></tbody>
                    </table>
                </div>
            </div>
            
            <!-- Activity Tab -->
            <div id="activityTab" class="tab-pane">
                <h2>Activity Logs</h2>
                <div class="table-container">
                    <table id="activityTable">
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>User</th>
                                <th>Activity</th>
                                <th>Details</th>
                                <th>IP Address</th>
                                <th>Time</th>
                            </tr>
                        </thead>
                        <tbody></tbody>
                    </table>
                </div>
            </div>
            
            <!-- Settings Tab -->
            <div id="settingsTab" class="tab-pane">
                <h2>Admin Settings</h2>
                
                <div class="settings-section">
                    <h3>🔐 Change Admin Password</h3>
                    <p style="color: #666; margin-bottom: 20px;">Update your admin password for security</p>
                    
                    <form id="changeAdminPasswordForm" style="max-width: 500px;">
                        <div class="form-group">
                            <label>Current Password:</label>
                            <input type="password" id="admin_current_password" required>
                        </div>
                        <div class="form-group">
                            <label>New Password:</label>
                            <input type="password" id="admin_new_password" minlength="6" required>
                            <small>Minimum 6 characters. Current: admin.123</small>
                        </div>
                        <div class="form-group">
                            <label>Confirm New Password:</label>
                            <input type="password" id="admin_confirm_password" required>
                        </div>
                        <button type="submit" class="btn btn-primary">Change Password</button>
                    </form>
                    
                    <div id="passwordChangeMessage" style="margin-top: 20px;"></div>
                </div>
                
                <hr style="margin: 40px 0;">
                
                <div class="settings-section">
                    <h3>📊 System Information</h3>
                    <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; margin-top: 15px;">
                        <p><strong>Admin Username:</strong> admin</p>
                        <p><strong>Current Password:</strong> admin.123</p>
                        <p><strong>Database:</strong> chat_system</p>
                        <p><strong>Session Active:</strong> Yes</p>
                    </div>
                </div>
            </div>
        </div>
    </div>
    
    <script src="admin.js"></script>
</body>
</html>
