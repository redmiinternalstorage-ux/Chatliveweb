// Block/Unblock user functionality
document.addEventListener('DOMContentLoaded', () => {
    const blockBtn = document.getElementById('blockUserBtn');
    
    if (blockBtn) {
        blockBtn.addEventListener('click', toggleBlockUser);
    }
});

async function toggleBlockUser() {
    if (!currentChatUser) return;
    
    const isBlocked = document.getElementById('blockUserBtn').textContent.includes('Unblock');
    const action = isBlocked ? 'unblock_user' : 'block_user';
    const confirmMsg = isBlocked 
        ? `Unblock ${currentChatUser.full_name || currentChatUser.username}?`
        : `Block ${currentChatUser.full_name || currentChatUser.username}? You won't be able to send or receive messages.`;
    
    if (!confirm(confirmMsg)) return;
    
    try {
        const formData = new FormData();
        formData.append('blocked_id', currentChatUser.id);
        
        const response = await fetch(`api.php?action=${action}`, {
            method: 'POST',
            body: formData
        });
        
        const data = await response.json();
        
        if (data.success) {
            alert(data.message);
            
            // Update button
            const blockBtn = document.getElementById('blockUserBtn');
            if (isBlocked) {
                blockBtn.textContent = '🚫';
                blockBtn.title = 'Block User';
            } else {
                blockBtn.textContent = '✅';
                blockBtn.title = 'Unblock User';
            }
            
            // Reload users list
            loadUsers();
        } else {
            alert('Error: ' + data.message);
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Failed to update block status');
    }
}

// Check block status when opening chat
async function checkBlockStatus(userId) {
    try {
        const response = await fetch(`api.php?action=check_blocked&user_id=${userId}`);
        const data = await response.json();
        
        const blockBtn = document.getElementById('blockUserBtn');
        blockBtn.style.display = 'block';
        
        if (data.is_blocked) {
            blockBtn.textContent = '✅';
            blockBtn.title = 'Unblock User';
        } else {
            blockBtn.textContent = '🚫';
            blockBtn.title = 'Block User';
        }
    } catch (error) {
        console.error('Error checking block status:', error);
    }
}
