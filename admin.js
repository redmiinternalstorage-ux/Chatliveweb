document.addEventListener('DOMContentLoaded', () => {
    checkSession();
    loadStats();
    loadUsers();
    
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const tab = btn.dataset.tab;
            switchTab(tab);
        });
    });
    
    document.getElementById('logoutBtn').addEventListener('click', logout);
    document.getElementById('backToChatBtn').addEventListener('click', () => {
        window.location.href = 'chat.html';
    });
    
    // Export buttons
    document.getElementById('exportMyDataBtn').addEventListener('click', exportMyData);
    document.getElementById('exportUsersBtn').addEventListener('click', exportUsers);
    document.getElementById('exportMessagesBtn').addEventListener('click', exportMessages);
    document.getElementById('exportActivityBtn').addEventListener('click', exportActivity);
    
    setInterval(loadStats, 10000);
});

async function checkSession() {
    try {
        const response = await fetch('check_session.php');
        const data = await response.json();
        
        if (!data.logged_in || !data.is_admin) {
            alert('Access denied. Admin privileges required.');
            window.location.href = 'index.html';
        }
    } catch (error) {
        console.error('Error checking session:', error);
        window.location.href = 'index.html';
    }
}

function switchTab(tab) {
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelectorAll('.tab-pane').forEach(pane => pane.classList.remove('active'));
    
    document.querySelector(`[data-tab="${tab}"]`).classList.add('active');
    document.getElementById(`${tab}Tab`).classList.add('active');
    
    if (tab === 'users') loadUsers();
    else if (tab === 'messages') loadMessages();
    else if (tab === 'activity') loadActivity();
    else if (tab === 'deletion') loadDeletionRequests();
    else if (tab === 'settings') setupSettingsTab();
}

function setupSettingsTab() {
    const form = document.getElementById('changeAdminPasswordForm');
    if (form && !form.dataset.initialized) {
        form.dataset.initialized = 'true';
        form.addEventListener('submit', changeAdminPassword);
    }
}

async function loadStats() {
    try {
        const response = await fetch('admin_api.php?action=get_stats');
        const data = await response.json();
        
        if (data.success) {
            document.getElementById('totalUsers').textContent = data.stats.total_users;
            document.getElementById('onlineUsers').textContent = data.stats.online_users;
            document.getElementById('totalMessages').textContent = data.stats.total_messages;
            document.getElementById('todayMessages').textContent = data.stats.today_messages;
        }
    } catch (error) {
        console.error('Error loading stats:', error);
    }
}

async function loadUsers() {
    try {
        const response = await fetch('admin_api.php?action=get_all_users');
        const data = await response.json();
        
        if (data.success) {
            const tbody = document.querySelector('#usersTable tbody');
            tbody.innerHTML = '';
            
            data.users.forEach(user => {
                const tr = document.createElement('tr');
                tr.innerHTML = `
                    <td>${user.id}</td>
                    <td>${user.username}</td>
                    <td>${user.full_name || '-'}</td>
                    <td><span class="status ${user.is_online ? 'online' : 'offline'}"></span> ${user.is_online ? 'Online' : 'Offline'}</td>
                    <td>${user.last_seen ? formatDateTime(user.last_seen) : '-'}</td>
                    <td>${formatDateTime(user.created_at)}</td>
                    <td><button class="btn btn-danger btn-sm" onclick="deleteUser(${user.id})">Delete</button></td>
                `;
                tbody.appendChild(tr);
            });
        }
    } catch (error) {
        console.error('Error loading users:', error);
    }
}

async function loadMessages() {
    try {
        const response = await fetch('admin_api.php?action=get_all_messages');
        const data = await response.json();
        
        if (data.success) {
            const tbody = document.querySelector('#messagesTable tbody');
            tbody.innerHTML = '';
            
            data.messages.forEach(msg => {
                const tr = document.createElement('tr');
                tr.innerHTML = `
                    <td>${msg.id}</td>
                    <td>${msg.sender_username}</td>
                    <td>${msg.receiver_username}</td>
                    <td>${msg.message.substring(0, 50)}${msg.message.length > 50 ? '...' : ''}</td>
                    <td>${formatDateTime(msg.created_at)}</td>
                    <td>${msg.is_read ? '✓' : '✗'}</td>
                `;
                tbody.appendChild(tr);
            });
        }
    } catch (error) {
        console.error('Error loading messages:', error);
    }
}

async function loadActivity() {
    try {
        const response = await fetch('admin_api.php?action=get_activity_logs');
        const data = await response.json();
        
        if (data.success) {
            const tbody = document.querySelector('#activityTable tbody');
            tbody.innerHTML = '';
            
            data.logs.forEach(log => {
                const tr = document.createElement('tr');
                tr.innerHTML = `
                    <td>${log.id}</td>
                    <td>${log.username}</td>
                    <td>${log.activity_type}</td>
                    <td>${log.activity_details}</td>
                    <td>${log.ip_address}</td>
                    <td>${formatDateTime(log.created_at)}</td>
                `;
                tbody.appendChild(tr);
            });
        }
    } catch (error) {
        console.error('Error loading activity:', error);
    }
}

async function deleteUser(userId) {
    if (!confirm('Are you sure you want to delete this user?')) return;
    
    try {
        const formData = new FormData();
        formData.append('user_id', userId);
        
        const response = await fetch('admin_api.php?action=delete_user', {
            method: 'POST',
            body: formData
        });
        
        const data = await response.json();
        
        if (data.success) {
            alert('User deleted successfully');
            loadUsers();
            loadStats();
        } else {
            alert(data.message);
        }
    } catch (error) {
        console.error('Error deleting user:', error);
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

async function changeAdminPassword(e) {
    e.preventDefault();
    
    const currentPassword = document.getElementById('admin_current_password').value;
    const newPassword = document.getElementById('admin_new_password').value;
    const confirmPassword = document.getElementById('admin_confirm_password').value;
    const messageDiv = document.getElementById('passwordChangeMessage');
    
    // Validation
    if (newPassword !== confirmPassword) {
        messageDiv.innerHTML = '<p style="color: red;">❌ New passwords do not match!</p>';
        return;
    }
    
    if (newPassword.length < 6) {
        messageDiv.innerHTML = '<p style="color: red;">❌ Password must be at least 6 characters!</p>';
        return;
    }
    
    messageDiv.innerHTML = '<p style="color: blue;">⏳ Changing password...</p>';
    
    try {
        const formData = new FormData();
        formData.append('current_password', currentPassword);
        formData.append('new_password', newPassword);
        
        const response = await fetch('admin_api.php?action=change_admin_password', {
            method: 'POST',
            body: formData
        });
        
        const data = await response.json();
        
        if (data.success) {
            messageDiv.innerHTML = '<p style="color: green;">✅ Password changed successfully!</p>';
            document.getElementById('changeAdminPasswordForm').reset();
            
            // Update the display
            setTimeout(() => {
                messageDiv.innerHTML = '<p style="color: green;">✅ Password updated. Please use your new password on next login.</p>';
            }, 2000);
        } else {
            messageDiv.innerHTML = `<p style="color: red;">❌ ${data.message}</p>`;
        }
    } catch (error) {
        console.error('Error changing password:', error);
        messageDiv.innerHTML = '<p style="color: red;">❌ Error changing password. Please try again.</p>';
    }
}

function formatDateTime(datetime) {
    const date = new Date(datetime);
    return date.toLocaleString('en-US', { 
        year: 'numeric', 
        month: 'short', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}


// Excel Export Functions
function exportMyData() {
    window.location.href = 'export_data.php?type=mydata';
}

function exportUsers() {
    window.location.href = 'export_data.php?type=users';
}

function exportMessages() {
    window.location.href = 'export_data.php?type=messages';
}

function exportActivity() {
    window.location.href = 'export_data.php?type=activity';
}

// Alternative: Export as CSV using JavaScript
function exportToCSV(data, filename) {
    const csv = arrayToCSV(data);
    downloadCSV(csv, filename);
}

function arrayToCSV(data) {
    if (!data || data.length === 0) return '';
    
    const headers = Object.keys(data[0]);
    const csvRows = [];
    
    // Add headers
    csvRows.push(headers.join(','));
    
    // Add data rows
    for (const row of data) {
        const values = headers.map(header => {
            const value = row[header] || '';
            // Escape quotes and wrap in quotes if contains comma
            const escaped = ('' + value).replace(/"/g, '""');
            return `"${escaped}"`;
        });
        csvRows.push(values.join(','));
    }
    
    return csvRows.join('\n');
}

function downloadCSV(csv, filename) {
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.setAttribute('hidden', '');
    a.setAttribute('href', url);
    a.setAttribute('download', filename);
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
}


async function loadDeletionRequests() {
    try {
        const response = await fetch('admin_api.php?action=get_deletion_requests');
        const data = await response.json();
        
        if (data.success) {
            const tbody = document.querySelector('#deletionTable tbody');
            tbody.innerHTML = '';
            
            if (data.requests.length === 0) {
                tbody.innerHTML = '<tr><td colspan="6" style="text-align: center;">No deletion requests</td></tr>';
                return;
            }
            
            data.requests.forEach(req => {
                const row = document.createElement('tr');
                
                let statusBadge = '';
                if (req.status === 'pending') {
                    statusBadge = '<span style="background: #ffc107; color: #000; padding: 3px 8px; border-radius: 3px; font-size: 12px;">Pending</span>';
                } else if (req.status === 'approved') {
                    statusBadge = '<span style="background: #28a745; color: #fff; padding: 3px 8px; border-radius: 3px; font-size: 12px;">Approved</span>';
                } else {
                    statusBadge = '<span style="background: #dc3545; color: #fff; padding: 3px 8px; border-radius: 3px; font-size: 12px;">Rejected</span>';
                }
                
                let actions = '';
                if (req.status === 'pending') {
                    actions = `
                        <button onclick="approveDeletion(${req.id}, ${req.user_id}, '${req.username}')" class="btn btn-sm btn-success">Approve</button>
                        <button onclick="rejectDeletion(${req.id})" class="btn btn-sm btn-danger">Reject</button>
                    `;
                } else {
                    actions = '<span style="color: #999;">Processed</span>';
                }
                
                row.innerHTML = `
                    <td>${req.id}</td>
                    <td><strong>${req.username}</strong></td>
                    <td>${req.reason || '<em>No reason provided</em>'}</td>
                    <td>${statusBadge}</td>
                    <td>${formatDateTime(req.requested_at)}</td>
                    <td>${actions}</td>
                `;
                tbody.appendChild(row);
            });
        }
    } catch (error) {
        console.error('Error loading deletion requests:', error);
    }
}

async function approveDeletion(requestId, userId, username) {
    if (!confirm(`Are you sure you want to APPROVE and DELETE account "${username}"? This action CANNOT be undone!`)) {
        return;
    }
    
    try {
        const formData = new FormData();
        formData.append('request_id', requestId);
        formData.append('user_id', userId);
        
        const response = await fetch('admin_api.php?action=approve_deletion', {
            method: 'POST',
            body: formData
        });
        
        const data = await response.json();
        
        if (data.success) {
            alert('Account deleted successfully!');
            loadDeletionRequests();
            loadUsers();
            loadStats();
        } else {
            alert('Error: ' + data.message);
        }
    } catch (error) {
        console.error('Error approving deletion:', error);
        alert('Error approving deletion request');
    }
}

async function rejectDeletion(requestId) {
    if (!confirm('Are you sure you want to reject this deletion request?')) {
        return;
    }
    
    try {
        const formData = new FormData();
        formData.append('request_id', requestId);
        
        const response = await fetch('admin_api.php?action=reject_deletion', {
            method: 'POST',
            body: formData
        });
        
        const data = await response.json();
        
        if (data.success) {
            alert('Deletion request rejected');
            loadDeletionRequests();
        } else {
            alert('Error: ' + data.message);
        }
    } catch (error) {
        console.error('Error rejecting deletion:', error);
        alert('Error rejecting deletion request');
    }
}

function formatDateTime(datetime) {
    const date = new Date(datetime);
    return date.toLocaleString('en-US', { 
        year: 'numeric', 
        month: 'short', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}


// Broadcast functionality removed - using simple chat only

// Broadcast functions removed

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function showMessage(element, message, type) {
    element.className = `message ${type}`;
    element.textContent = message;
    element.style.display = 'block';
    
    setTimeout(() => {
        element.style.display = 'none';
    }, 5000);
}


// Admin Chat functionality
let adminCurrentChatUser = null;
let adminChatInterval = null;

document.addEventListener('DOMContentLoaded', () => {
    const adminChatSearch = document.getElementById('adminChatSearch');
    const adminChatSend = document.getElementById('adminChatSend');
    const adminChatInput = document.getElementById('adminChatInput');
    
    if (adminChatSearch) {
        adminChatSearch.addEventListener('input', () => {
            loadAdminChatUsers(adminChatSearch.value);
        });
    }
    
    if (adminChatSend) {
        adminChatSend.addEventListener('click', sendAdminMessage);
    }
    
    if (adminChatInput) {
        adminChatInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                sendAdminMessage();
            }
        });
    }
});

async function loadAdminChatUsers(search = '') {
    try {
        const response = await fetch(`api.php?action=get_users&search=${search}`);
        const data = await response.json();
        
        if (data.success) {
            const usersList = document.getElementById('adminChatUsersList');
            
            if (data.users.length === 0) {
                usersList.innerHTML = '<div style="padding: 20px; text-align: center; color: #666;">No users found</div>';
                return;
            }
            
            usersList.innerHTML = data.users.map(user => {
                const isOnline = user.is_online == 1;
                const hasUnread = user.unread_count > 0;
                const lastMessage = user.last_message ? (user.last_message.substring(0, 30) + (user.last_message.length > 30 ? '...' : '')) : 'No messages yet';
                
                return `
                    <div class="admin-chat-user-item" onclick="selectAdminChatUser(${user.id}, '${escapeQuotes(user.username)}', '${escapeQuotes(user.full_name || user.username)}')" 
                         style="padding: 12px; border-bottom: 1px solid #eee; cursor: pointer; transition: all 0.2s; position: relative; ${hasUnread ? 'background: #e3f2fd;' : ''}"
                         onmouseover="this.style.background='#f0f0f0'" 
                         onmouseout="this.style.background='${hasUnread ? '#e3f2fd' : 'white'}'">
                        <div style="display: flex; justify-content: space-between; align-items: start;">
                            <div style="flex: 1;">
                                <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 4px;">
                                    <span style="width: 8px; height: 8px; border-radius: 50%; background: ${isOnline ? '#28a745' : '#6c757d'};"></span>
                                    <strong style="font-size: 14px;">${user.full_name || user.username}</strong>
                                </div>
                                <div style="font-size: 12px; color: #666; margin-left: 16px;">${lastMessage}</div>
                            </div>
                            ${hasUnread ? `<span style="background: #dc3545; color: white; padding: 3px 8px; border-radius: 12px; font-size: 11px; font-weight: bold;">${user.unread_count}</span>` : ''}
                        </div>
                    </div>
                `;
            }).join('');
        }
    } catch (error) {
        console.error('Error loading users:', error);
        document.getElementById('adminChatUsersList').innerHTML = '<div style="padding: 20px; text-align: center; color: #dc3545;">Error loading users</div>';
    }
}

function escapeQuotes(str) {
    return str ? str.replace(/'/g, "\\'").replace(/"/g, '&quot;') : '';
}

function selectAdminChatUser(userId, username, fullName) {
    adminCurrentChatUser = { id: userId, username: username, full_name: fullName };
    
    document.getElementById('adminChatWelcome').style.display = 'none';
    document.getElementById('adminChatWindow').style.display = 'flex';
    document.getElementById('adminChatUsername').textContent = fullName || username;
    document.getElementById('adminChatStatus').textContent = `@${username}`;
    
    loadAdminChatMessages();
    
    // Clear previous interval
    if (adminChatInterval) {
        clearInterval(adminChatInterval);
    }
    
    // Auto-refresh messages every 3 seconds
    adminChatInterval = setInterval(loadAdminChatMessages, 3000);
}

async function loadAdminChatMessages() {
    if (!adminCurrentChatUser) return;
    
    try {
        const response = await fetch(`api.php?action=get_messages&user_id=${adminCurrentChatUser.id}`);
        const data = await response.json();
        
        if (data.success) {
            const container = document.getElementById('adminChatMessages');
            const currentScroll = container.scrollTop;
            const isAtBottom = container.scrollHeight - container.scrollTop === container.clientHeight;
            
            container.innerHTML = data.messages.map(msg => {
                const isAdmin = msg.sender_id == sessionStorage.getItem('user_id') || msg.username === 'admin';
                
                return `
                    <div style="display: flex; justify-content: ${isAdmin ? 'flex-end' : 'flex-start'}; margin-bottom: 15px;">
                        <div style="max-width: 70%; background: ${isAdmin ? '#007bff' : 'white'}; 
                                    color: ${isAdmin ? 'white' : '#333'}; padding: 10px 15px; 
                                    border-radius: 10px; box-shadow: 0 2px 5px rgba(0,0,0,0.1);">
                            <div>${msg.message}</div>
                            <div style="font-size: 10px; opacity: 0.7; margin-top: 5px; text-align: right;">
                                ${formatTime(msg.created_at)}
                            </div>
                        </div>
                    </div>
                `;
            }).join('');
            
            // Scroll to bottom if was at bottom or first load
            if (isAtBottom || currentScroll === 0) {
                container.scrollTop = container.scrollHeight;
            }
        }
    } catch (error) {
        console.error('Error loading messages:', error);
    }
}

async function sendAdminMessage() {
    const input = document.getElementById('adminChatInput');
    const message = input.value.trim();
    
    if (!message || !adminCurrentChatUser) return;
    
    try {
        const formData = new FormData();
        formData.append('receiver_id', adminCurrentChatUser.id);
        formData.append('message', message);
        
        const response = await fetch('api.php?action=send_message', {
            method: 'POST',
            body: formData
        });
        
        const data = await response.json();
        
        if (data.success) {
            input.value = '';
            loadAdminChatMessages();
        }
    } catch (error) {
        console.error('Error sending message:', error);
    }
}

function formatTime(timestamp) {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now - date;
    
    if (diff < 60000) return 'Just now';
    if (diff < 3600000) return Math.floor(diff / 60000) + 'm ago';
    if (diff < 86400000) return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

// Update switchTab to load chat users when chat tab is opened
const originalSwitchTab2 = switchTab;
switchTab = function(tab) {
    if (typeof originalSwitchTab2 === 'function') {
        originalSwitchTab2(tab);
    }
    
    if (tab === 'chat') {
        loadAdminChatUsers();
    }
    
    // Clear chat interval when leaving chat tab
    if (tab !== 'chat' && adminChatInterval) {
        clearInterval(adminChatInterval);
        adminChatInterval = null;
    }
};
