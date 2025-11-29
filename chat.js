let currentChatUser = null;
let messageInterval = null;

// Load users on page load
document.addEventListener('DOMContentLoaded', () => {
    checkSession();
    loadUsers();
    checkAdminStatus();
    requestNotificationPermission();
    startNotificationCheck();
    
    document.getElementById('searchUsers').addEventListener('input', (e) => {
        loadUsers(e.target.value);
    });
    
    document.getElementById('sendMessageBtn').addEventListener('click', sendMessage);
    document.getElementById('messageText').addEventListener('keypress', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    });
    
    document.getElementById('logoutBtn').addEventListener('click', logout);
    document.getElementById('myProfileBtn').addEventListener('click', () => showProfile(null));
    document.getElementById('viewProfileBtn').addEventListener('click', () => showProfile(currentChatUser));
    document.getElementById('userSettingsBtn').addEventListener('click', showUserSettings);
    document.getElementById('adminPanelBtn').addEventListener('click', () => {
        window.location.href = 'admin.php';
    });
    
    // Settings modal close button
    document.getElementById('closeSettings').addEventListener('click', () => {
        document.getElementById('settingsModal').style.display = 'none';
    });
    
    // File attachment event listeners
    document.getElementById('attachImageBtn').addEventListener('click', () => {
        document.getElementById('imageInput').click();
    });
    
    document.getElementById('attachDocBtn').addEventListener('click', () => {
        document.getElementById('documentInput').click();
    });
    
    document.getElementById('attachAudioBtn').addEventListener('click', () => {
        document.getElementById('audioInput').click();
    });
    
    // File upload handlers
    document.getElementById('imageInput').addEventListener('change', (e) => {
        if (e.target.files[0]) uploadFile(e.target.files[0], 'image');
    });
    
    document.getElementById('documentInput').addEventListener('change', (e) => {
        if (e.target.files[0]) uploadFile(e.target.files[0], 'document');
    });
    
    document.getElementById('audioInput').addEventListener('change', (e) => {
        if (e.target.files[0]) uploadFile(e.target.files[0], 'audio');
    });
    
    const modal = document.getElementById('profileModal');
    document.querySelector('.close').addEventListener('click', () => {
        modal.style.display = 'none';
    });
});

async function checkSession() {
    try {
        const response = await fetch('check_session.php');
        const data = await response.json();
        
        if (!data.logged_in) {
            window.location.href = 'index.html';
        }
    } catch (error) {
        console.error('Error checking session:', error);
        window.location.href = 'index.html';
    }
}

async function loadUsers(search = '') {
    try {
        const response = await fetch(`api.php?action=get_users&search=${search}`);
        const data = await response.json();
        
        if (!data.success && data.message === 'Not authenticated') {
            window.location.href = 'index.html';
            return;
        }
        
        if (data.success) {
            const usersList = document.getElementById('usersList');
            usersList.innerHTML = '';
            
            data.users.forEach(user => {
                const userItem = document.createElement('div');
                userItem.className = 'user-item';
                
                // Add unread class if has unread messages
                if (user.unread_count > 0) {
                    userItem.classList.add('has-unread');
                }
                
                const lastSeenText = user.is_online ? 
                    'Online' : 
                    (user.last_seen ? formatLastSeen(user.last_seen) : 'Offline');
                
                userItem.innerHTML = `
                    <h4>
                        <span class="status ${user.is_online ? 'online' : 'offline'}"></span>
                        ${user.full_name || user.username}
                        ${user.unread_count > 0 ? 
                            `<span class="unread-badge">${user.unread_count}</span>` 
                            : ''}
                    </h4>
                    <p style="font-size: 12px; color: #6c757d; margin: 2px 0;">
                        @${user.username} • ${lastSeenText}
                    </p>
                    ${user.last_message ? 
                        `<p class="user-preview">${user.last_message.length > 35 ? 
                            user.last_message.substring(0, 35) + '...' : 
                            user.last_message}</p>` 
                        : ''}
                `;
                userItem.addEventListener('click', () => openChat(user));
                usersList.appendChild(userItem);
            });
        }
    } catch (error) {
        console.error('Error loading users:', error);
    }
}

function openChat(user) {
    currentChatUser = user;
    
    document.querySelector('.welcome-screen').style.display = 'none';
    document.getElementById('chatWindow').style.display = 'flex';
    
    document.getElementById('chatUsername').textContent = user.full_name || user.username;
    document.getElementById('chatUserStatus').className = `status ${user.is_online ? 'online' : 'offline'}`;
    
    document.querySelectorAll('.user-item').forEach(item => item.classList.remove('active'));
    event.currentTarget.classList.add('active');
    
    // Check block status
    if (typeof checkBlockStatus === 'function') {
        checkBlockStatus(user.id);
    }
    
    loadMessages();
    
    if (messageInterval) clearInterval(messageInterval);
    messageInterval = setInterval(loadMessages, 3000);
}

async function loadMessages() {
    if (!currentChatUser) return;
    
    try {
        const response = await fetch(`api.php?action=get_messages&user_id=${currentChatUser.id}`);
        const data = await response.json();
        
        if (data.success) {
            const container = document.getElementById('messagesContainer');
            container.innerHTML = '';
            
            data.messages.forEach(msg => {
                const messageDiv = document.createElement('div');
                messageDiv.className = `message ${msg.sender_id == currentChatUser.id ? 'received' : 'sent'}`;
                
                let content = '';
                
                // Display based on message type
                if (msg.message_type === 'image') {
                    content = `
                        <img src="${msg.file_path}" class="message-image" onclick="window.open('${msg.file_path}', '_blank')">
                        ${msg.message ? `<div>${msg.message}</div>` : ''}
                    `;
                } else if (msg.message_type === 'document') {
                    const filename = msg.file_path.split('/').pop();
                    content = `
                        <div class="message-document">
                            <div class="doc-icon">📄</div>
                            <div class="doc-info">
                                <div class="doc-name">${msg.message}</div>
                                <a href="${msg.file_path}" download class="doc-download">Download</a>
                            </div>
                        </div>
                    `;
                } else if (msg.message_type === 'audio') {
                    content = `
                        <audio controls class="message-audio">
                            <source src="${msg.file_path}">
                            Your browser does not support audio playback.
                        </audio>
                    `;
                } else if (msg.message_type === 'video') {
                    content = `
                        <video controls class="message-video">
                            <source src="${msg.file_path}">
                            Your browser does not support video playback.
                        </video>
                        ${msg.message ? `<div>${msg.message}</div>` : ''}
                    `;
                } else {
                    content = `<div>${msg.message}</div>`;
                }
                
                messageDiv.innerHTML = `
                    <div class="message-bubble">
                        ${content}
                        <div class="message-time">${formatTime(msg.created_at)}</div>
                    </div>
                `;
                container.appendChild(messageDiv);
            });
            
            container.scrollTop = container.scrollHeight;
        }
    } catch (error) {
        console.error('Error loading messages:', error);
    }
}

async function sendMessage() {
    const messageText = document.getElementById('messageText');
    const message = messageText.value.trim();
    
    if (!message || !currentChatUser) return;
    
    try {
        const formData = new FormData();
        formData.append('receiver_id', currentChatUser.id);
        formData.append('message', message);
        
        const response = await fetch('api.php?action=send_message', {
            method: 'POST',
            body: formData
        });
        
        const data = await response.json();
        
        if (data.success) {
            messageText.value = '';
            loadMessages();
            // Refresh user list to update sorting
            loadUsers();
        }
    } catch (error) {
        console.error('Error sending message:', error);
    }
}

async function showProfile(user) {
    console.log('showProfile called with user:', user);
    const modal = document.getElementById('profileModal');
    const content = document.getElementById('profileContent');
    
    if (!modal) {
        console.error('Profile modal not found!');
        alert('Error: Profile modal not found. Please refresh the page.');
        return;
    }
    
    try {
        const userId = user ? user.id : '';
        console.log('Fetching profile for user ID:', userId);
        // If userId is empty, don't send it (API will use current user's ID)
        const url = userId ? `api.php?action=get_profile&user_id=${userId}` : 'api.php?action=get_profile';
        const response = await fetch(url);
        const data = await response.json();
        console.log('Profile data received:', data);
        
        if (data.success) {
            const u = data.user;
            const isOwnProfile = !user; // If no user passed, it's own profile
            
            content.innerHTML = `
                <div style="text-align: center;">
                    <h3>${u.full_name || u.username}</h3>
                    <p>@${u.username}</p>
                    <p>${u.bio || 'No bio available'}</p>
                    <p><small>Joined: ${formatDate(u.created_at)}</small></p>
                    ${isOwnProfile ? `
                        <button id="editProfileBtn" class="btn btn-primary" style="margin-top: 15px;">Edit Profile</button>
                    ` : ''}
                </div>
            `;
            
            if (isOwnProfile) {
                setTimeout(() => {
                    const editBtn = document.getElementById('editProfileBtn');
                    if (editBtn) {
                        editBtn.addEventListener('click', () => {
                            console.log('Edit Profile clicked');
                            showEditProfile(u);
                        });
                    }
                }, 100);
            }
            
            modal.style.display = 'block';
        } else {
            console.error('Profile fetch failed:', data.message);
            alert('Error loading profile: ' + data.message);
        }
    } catch (error) {
        console.error('Error loading profile:', error);
        alert('Error loading profile. Check console for details.');
    }
}

function showEditProfile(user) {
    console.log('showEditProfile called with user:', user);
    const content = document.getElementById('profileContent');
    
    content.innerHTML = `
        <h3>Edit Profile</h3>
        <form id="editProfileForm">
            <div class="form-group" style="text-align: center; margin-bottom: 20px;">
                <label>Profile Picture:</label>
                <div style="margin: 10px 0;">
                    <img id="profilePreview" src="${user.profile_image || 'https://via.placeholder.com/120?text=No+Image'}" 
                         style="width: 120px; height: 120px; border-radius: 50%; object-fit: cover; border: 3px solid #007bff;">
                </div>
                <input type="file" id="profile_picture_input" accept="image/*" style="display: none;">
                <button type="button" id="changeProfilePicBtn" class="btn btn-secondary">Change Picture</button>
            </div>
            <div class="form-group">
                <label>Username:</label>
                <input type="text" id="edit_username" value="${user.username}" required minlength="3">
                <small style="color: #6c757d;">Username must be unique</small>
            </div>
            <div class="form-group">
                <label>Full Name:</label>
                <input type="text" id="edit_full_name" value="${user.full_name || ''}" required>
            </div>
            <div class="form-group">
                <label>Bio:</label>
                <textarea id="edit_bio" rows="3" maxlength="500">${user.bio || ''}</textarea>
            </div>
            <button type="submit" class="btn btn-primary">Save Changes</button>
            <button type="button" id="cancelEditBtn" class="btn btn-secondary">Cancel</button>
        </form>
        <hr style="margin: 20px 0;">
        <h4>Change Password</h4>
        <form id="changePasswordForm">
            <div class="form-group">
                <label>Current Password:</label>
                <input type="password" id="current_password" required>
            </div>
            <div class="form-group">
                <label>New Password:</label>
                <input type="password" id="new_password" minlength="6" required>
            </div>
            <div class="form-group">
                <label>Confirm New Password:</label>
                <input type="password" id="confirm_new_password" required>
            </div>
            <button type="submit" class="btn btn-primary">Change Password</button>
        </form>
        <hr style="margin: 20px 0;">
        <h4 style="color: #dc3545;">⚠️ Delete Account</h4>
        <p style="color: #666; font-size: 14px;">Request account deletion. Admin will review and process your request.</p>
        <form id="deleteAccountForm">
            <div class="form-group">
                <label>Confirm Username:</label>
                <input type="text" id="delete_username" placeholder="Enter your username" required>
            </div>
            <div class="form-group">
                <label>Confirm Password:</label>
                <input type="password" id="delete_password" placeholder="Enter your password" required>
            </div>
            <div class="form-group">
                <label>Reason for Deletion (Optional):</label>
                <textarea id="delete_reason" rows="3" placeholder="Why do you want to delete your account?"></textarea>
            </div>
            <button type="submit" class="btn btn-danger">Request Account Deletion</button>
        </form>
        <div id="profileEditMessage" style="margin-top: 15px;"></div>
    `;
    
    // Profile picture change handler
    document.getElementById('changeProfilePicBtn').addEventListener('click', () => {
        document.getElementById('profile_picture_input').click();
    });
    
    document.getElementById('profile_picture_input').addEventListener('change', (e) => {
        if (e.target.files[0]) {
            const reader = new FileReader();
            reader.onload = function(event) {
                document.getElementById('profilePreview').src = event.target.result;
            };
            reader.readAsDataURL(e.target.files[0]);
        }
    });
    
    document.getElementById('editProfileForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        await updateProfile();
    });
    
    document.getElementById('changePasswordForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        await changePassword();
    });
    
    document.getElementById('deleteAccountForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        await requestAccountDeletion();
    });
    
    document.getElementById('cancelEditBtn').addEventListener('click', () => {
        showProfile(null);
    });
}

async function updateProfile() {
    const username = document.getElementById('edit_username').value.trim();
    const fullName = document.getElementById('edit_full_name').value.trim();
    const bio = document.getElementById('edit_bio').value.trim();
    const profilePicInput = document.getElementById('profile_picture_input');
    const messageDiv = document.getElementById('profileEditMessage');
    
    try {
        const formData = new FormData();
        formData.append('username', username);
        formData.append('full_name', fullName);
        formData.append('bio', bio);
        
        // Add profile picture if selected
        if (profilePicInput.files[0]) {
            formData.append('profile_picture', profilePicInput.files[0]);
        }
        
        const response = await fetch('api.php?action=update_profile', {
            method: 'POST',
            body: formData
        });
        
        const data = await response.json();
        
        if (data.success) {
            messageDiv.innerHTML = '<p style="color: green;">✓ Profile updated successfully!</p>';
            setTimeout(() => {
                document.getElementById('profileModal').style.display = 'none';
                loadUsers(); // Refresh user list
            }, 1500);
        } else {
            messageDiv.innerHTML = `<p style="color: red;">✗ ${data.message}</p>`;
        }
    } catch (error) {
        messageDiv.innerHTML = '<p style="color: red;">✗ Error updating profile</p>';
    }
}

async function changePassword() {
    const currentPassword = document.getElementById('current_password').value;
    const newPassword = document.getElementById('new_password').value;
    const confirmPassword = document.getElementById('confirm_new_password').value;
    const messageDiv = document.getElementById('profileEditMessage');
    
    if (newPassword !== confirmPassword) {
        messageDiv.innerHTML = '<p style="color: red;">✗ New passwords do not match!</p>';
        return;
    }
    
    if (newPassword.length < 6) {
        messageDiv.innerHTML = '<p style="color: red;">✗ Password must be at least 6 characters!</p>';
        return;
    }
    
    try {
        const formData = new FormData();
        formData.append('current_password', currentPassword);
        formData.append('new_password', newPassword);
        
        const response = await fetch('api.php?action=change_password', {
            method: 'POST',
            body: formData
        });
        
        const data = await response.json();
        
        if (data.success) {
            messageDiv.innerHTML = '<p style="color: green;">✓ Password changed successfully!</p>';
            document.getElementById('changePasswordForm').reset();
        } else {
            messageDiv.innerHTML = `<p style="color: red;">✗ ${data.message}</p>`;
        }
    } catch (error) {
        messageDiv.innerHTML = '<p style="color: red;">✗ Error changing password</p>';
    }
}

async function showUserSettings() {
    const modal = document.getElementById('settingsModal');
    const content = document.getElementById('settingsContent');
    
    try {
        const response = await fetch('api.php?action=get_profile');
        const data = await response.json();
        
        if (data.success) {
            const user = data.user;
            
            content.innerHTML = `
                <div class="settings-container">
                    <!-- Profile Settings -->
                    <div class="settings-section">
                        <h3>👤 Profile Settings</h3>
                        <form id="settingsProfileForm">
                            <div class="form-group">
                                <label>Username:</label>
                                <input type="text" id="settings_username" value="${user.username}" required minlength="3">
                            </div>
                            <div class="form-group">
                                <label>Full Name:</label>
                                <input type="text" id="settings_full_name" value="${user.full_name || ''}" required>
                            </div>
                            <div class="form-group">
                                <label>Bio:</label>
                                <textarea id="settings_bio" rows="3" maxlength="500">${user.bio || ''}</textarea>
                            </div>
                            <button type="submit" class="btn btn-primary">Save Profile</button>
                        </form>
                        <div id="profileUpdateMessage" style="margin-top: 10px;"></div>
                    </div>
                    
                    <hr style="margin: 30px 0;">
                    
                    <!-- Password Settings -->
                    <div class="settings-section">
                        <h3>🔐 Change Password</h3>
                        <form id="settingsPasswordForm">
                            <div class="form-group">
                                <label>Current Password:</label>
                                <input type="password" id="settings_current_password" required>
                            </div>
                            <div class="form-group">
                                <label>New Password:</label>
                                <input type="password" id="settings_new_password" minlength="6" required>
                            </div>
                            <div class="form-group">
                                <label>Confirm New Password:</label>
                                <input type="password" id="settings_confirm_password" required>
                            </div>
                            <button type="submit" class="btn btn-primary">Change Password</button>
                        </form>
                        <div id="passwordUpdateMessage" style="margin-top: 10px;"></div>
                    </div>
                    
                    <hr style="margin: 30px 0;">
                    
                    <!-- Account Deletion -->
                    <div class="settings-section">
                        <h3 style="color: #dc3545;">⚠️ Delete Account</h3>
                        <p style="color: #666; font-size: 14px;">Request account deletion. Admin will review your request.</p>
                        <form id="settingsDeletionForm">
                            <div class="form-group">
                                <label>Confirm Username:</label>
                                <input type="text" id="settings_delete_username" placeholder="Enter your username" required>
                            </div>
                            <div class="form-group">
                                <label>Confirm Password:</label>
                                <input type="password" id="settings_delete_password" placeholder="Enter your password" required>
                            </div>
                            <div class="form-group">
                                <label>Reason (Optional):</label>
                                <textarea id="settings_delete_reason" rows="3" placeholder="Why do you want to delete your account?"></textarea>
                            </div>
                            <button type="submit" class="btn btn-danger">Request Account Deletion</button>
                        </form>
                        <div id="deletionMessage" style="margin-top: 10px;"></div>
                    </div>
                </div>
            `;
            
            // Profile form handler
            document.getElementById('settingsProfileForm').addEventListener('submit', async (e) => {
                e.preventDefault();
                await updateProfileFromSettings();
            });
            
            // Password form handler
            document.getElementById('settingsPasswordForm').addEventListener('submit', async (e) => {
                e.preventDefault();
                await changePasswordFromSettings();
            });
            
            // Deletion form handler
            document.getElementById('settingsDeletionForm').addEventListener('submit', async (e) => {
                e.preventDefault();
                await requestDeletionFromSettings();
            });
            
            modal.style.display = 'block';
        }
    } catch (error) {
        console.error('Error loading settings:', error);
        alert('Error loading settings');
    }
}

async function updateProfileFromSettings() {
    const username = document.getElementById('settings_username').value.trim();
    const fullName = document.getElementById('settings_full_name').value.trim();
    const bio = document.getElementById('settings_bio').value.trim();
    const messageDiv = document.getElementById('profileUpdateMessage');
    
    try {
        const formData = new FormData();
        formData.append('username', username);
        formData.append('full_name', fullName);
        formData.append('bio', bio);
        
        const response = await fetch('api.php?action=update_profile', {
            method: 'POST',
            body: formData
        });
        
        const data = await response.json();
        
        if (data.success) {
            messageDiv.innerHTML = '<p style="color: green;">✓ Profile updated successfully!</p>';
            setTimeout(() => {
                messageDiv.innerHTML = '';
            }, 3000);
        } else {
            messageDiv.innerHTML = `<p style="color: red;">✗ ${data.message}</p>`;
        }
    } catch (error) {
        messageDiv.innerHTML = '<p style="color: red;">✗ Error updating profile</p>';
    }
}

async function changePasswordFromSettings() {
    const currentPassword = document.getElementById('settings_current_password').value;
    const newPassword = document.getElementById('settings_new_password').value;
    const confirmPassword = document.getElementById('settings_confirm_password').value;
    const messageDiv = document.getElementById('passwordUpdateMessage');
    
    if (newPassword !== confirmPassword) {
        messageDiv.innerHTML = '<p style="color: red;">✗ New passwords do not match!</p>';
        return;
    }
    
    if (newPassword.length < 6) {
        messageDiv.innerHTML = '<p style="color: red;">✗ Password must be at least 6 characters!</p>';
        return;
    }
    
    try {
        const formData = new FormData();
        formData.append('current_password', currentPassword);
        formData.append('new_password', newPassword);
        
        const response = await fetch('api.php?action=change_password', {
            method: 'POST',
            body: formData
        });
        
        const data = await response.json();
        
        if (data.success) {
            messageDiv.innerHTML = '<p style="color: green;">✓ Password changed successfully!</p>';
            document.getElementById('settingsPasswordForm').reset();
            setTimeout(() => {
                messageDiv.innerHTML = '';
            }, 3000);
        } else {
            messageDiv.innerHTML = `<p style="color: red;">✗ ${data.message}</p>`;
        }
    } catch (error) {
        messageDiv.innerHTML = '<p style="color: red;">✗ Error changing password</p>';
    }
}

async function requestDeletionFromSettings() {
    const username = document.getElementById('settings_delete_username').value.trim();
    const password = document.getElementById('settings_delete_password').value;
    const reason = document.getElementById('settings_delete_reason').value.trim();
    const messageDiv = document.getElementById('deletionMessage');
    
    if (!username || !password) {
        messageDiv.innerHTML = '<p style="color: red;">✗ Username and password are required!</p>';
        return;
    }
    
    if (!confirm('Are you sure you want to request account deletion? This action cannot be undone once approved by admin.')) {
        return;
    }
    
    try {
        const formData = new FormData();
        formData.append('username', username);
        formData.append('password', password);
        formData.append('reason', reason);
        
        const response = await fetch('api.php?action=request_account_deletion', {
            method: 'POST',
            body: formData
        });
        
        const data = await response.json();
        
        if (data.success) {
            messageDiv.innerHTML = '<p style="color: green;">✓ Account deletion request submitted! Admin will review your request.</p>';
            document.getElementById('settingsDeletionForm').reset();
        } else {
            messageDiv.innerHTML = `<p style="color: red;">✗ ${data.message}</p>`;
        }
    } catch (error) {
        messageDiv.innerHTML = '<p style="color: red;">✗ Error submitting request</p>';
    }
}

async function requestAccountDeletion() {
    const username = document.getElementById('delete_username').value.trim();
    const password = document.getElementById('delete_password').value;
    const reason = document.getElementById('delete_reason').value.trim();
    const messageDiv = document.getElementById('profileEditMessage');
    
    if (!username || !password) {
        messageDiv.innerHTML = '<p style="color: red;">✗ Username and password are required!</p>';
        return;
    }
    
    if (!confirm('Are you sure you want to request account deletion? This action cannot be undone once approved by admin.')) {
        return;
    }
    
    try {
        const formData = new FormData();
        formData.append('username', username);
        formData.append('password', password);
        formData.append('reason', reason);
        
        const response = await fetch('api.php?action=request_account_deletion', {
            method: 'POST',
            body: formData
        });
        
        const data = await response.json();
        
        if (data.success) {
            messageDiv.innerHTML = '<p style="color: green;">✓ Account deletion request submitted! Admin will review your request.</p>';
            document.getElementById('deleteAccountForm').reset();
        } else {
            messageDiv.innerHTML = `<p style="color: red;">✗ ${data.message}</p>`;
        }
    } catch (error) {
        messageDiv.innerHTML = '<p style="color: red;">✗ Error submitting request</p>';
    }
}

async function checkAdminStatus() {
    try {
        const response = await fetch('check_admin.php');
        const data = await response.json();
        
        if (data.is_admin) {
            document.getElementById('adminPanelBtn').style.display = 'block';
        }
    } catch (error) {
        console.error('Error checking admin status:', error);
    }
}

async function logout() {
    try {
        await fetch('logout.php');
        window.location.href = 'index.html';
    } catch (error) {
        console.error('Error logging out:', error);
    }
}

function formatTime(datetime) {
    const date = new Date(datetime);
    return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
}

function formatDate(datetime) {
    const date = new Date(datetime);
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

function formatLastSeen(datetime) {
    if (!datetime) return 'Offline';
    
    const now = new Date();
    const lastSeen = new Date(datetime);
    const diffMs = now - lastSeen;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);
    
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} min ago`;
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    
    return lastSeen.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

// Notification functions
let lastMessageId = 0;
let notificationInterval = null;

async function requestNotificationPermission() {
    if ('Notification' in window) {
        if (Notification.permission === 'default') {
            const permission = await Notification.requestPermission();
            if (permission === 'granted') {
                console.log('Notification permission granted');
            }
        }
    }
}

function startNotificationCheck() {
    // Check for new messages every 5 seconds
    notificationInterval = setInterval(checkForNewMessages, 5000);
}

async function checkForNewMessages() {
    try {
        const response = await fetch('api.php?action=get_new_messages&last_id=' + lastMessageId);
        const data = await response.json();
        
        if (data.success && data.messages && data.messages.length > 0) {
            data.messages.forEach(msg => {
                // Update last message ID
                if (msg.id > lastMessageId) {
                    lastMessageId = msg.id;
                }
                
                // Show notification if not currently chatting with sender
                if (!currentChatUser || currentChatUser.id !== msg.sender_id) {
                    showNotification(msg);
                }
                
                // Play notification sound
                playNotificationSound();
            });
            
            // Refresh user list to show unread indicator
            loadUsers();
        }
    } catch (error) {
        console.error('Error checking for new messages:', error);
    }
}

function showNotification(message) {
    if ('Notification' in window && Notification.permission === 'granted') {
        const notification = new Notification('New Message from ' + message.sender_name, {
            body: message.message.substring(0, 100),
            icon: '/favicon.ico',
            badge: '/favicon.ico',
            tag: 'chat-message-' + message.id,
            requireInteraction: false,
            silent: false
        });
        
        notification.onclick = function() {
            window.focus();
            // Find and open chat with sender
            const user = { id: message.sender_id, username: message.sender_username, full_name: message.sender_name };
            openChat(user);
            notification.close();
        };
        
        // Auto close after 5 seconds
        setTimeout(() => notification.close(), 5000);
    } else {
        // Fallback: Show in-app notification
        showInAppNotification(message);
    }
}

function showInAppNotification(message) {
    const notifDiv = document.createElement('div');
    notifDiv.className = 'in-app-notification';
    notifDiv.innerHTML = `
        <strong>${message.sender_name}</strong>
        <p>${message.message.substring(0, 50)}${message.message.length > 50 ? '...' : ''}</p>
    `;
    
    document.body.appendChild(notifDiv);
    
    // Animate in
    setTimeout(() => notifDiv.classList.add('show'), 100);
    
    // Click to open chat
    notifDiv.onclick = function() {
        const user = { id: message.sender_id, username: message.sender_username, full_name: message.sender_name };
        openChat(user);
        notifDiv.remove();
    };
    
    // Auto remove after 5 seconds
    setTimeout(() => {
        notifDiv.classList.remove('show');
        setTimeout(() => notifDiv.remove(), 300);
    }, 5000);
}

function playNotificationSound() {
    // Create a simple notification sound
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    oscillator.frequency.value = 800;
    oscillator.type = 'sine';
    
    gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
    
    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.5);
}

// File upload function
async function uploadFile(file, type) {
    if (!file || !currentChatUser) return;
    
    // Show uploading indicator
    const messageText = document.getElementById('messageText');
    const originalPlaceholder = messageText.placeholder;
    messageText.placeholder = `Uploading ${type}...`;
    messageText.disabled = true;
    
    const formData = new FormData();
    formData.append('file', file);
    formData.append('receiver_id', currentChatUser.id);
    formData.append('file_type', type);
    formData.append('caption', '');
    
    try {
        const response = await fetch('upload_file.php', {
            method: 'POST',
            body: formData
        });
        
        const data = await response.json();
        
        if (data.success) {
            loadMessages(); // Refresh messages
            loadUsers(); // Refresh user list
            
            // Reset file input
            document.getElementById(`${type}Input`).value = '';
        } else {
            alert('Upload failed: ' + data.message);
        }
    } catch (error) {
        console.error('Upload error:', error);
        alert('Upload error. Please try again.');
    } finally {
        messageText.placeholder = originalPlaceholder;
        messageText.disabled = false;
    }
}
