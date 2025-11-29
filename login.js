document.getElementById('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value.trim();
    const messageDiv = document.getElementById('loginMessage');
    
    // Show loading message
    messageDiv.className = 'message';
    messageDiv.textContent = 'Logging in...';
    
    try {
        const formData = new FormData();
        formData.append('username', username);
        formData.append('password', password);
        
        const response = await fetch('login.php', {
            method: 'POST',
            body: formData
        });
        
        // Check if response is OK
        if (!response.ok) {
            throw new Error('Server error: ' + response.status);
        }
        
        const text = await response.text();
        console.log('Server response:', text); // Debug log
        
        let data;
        try {
            data = JSON.parse(text);
        } catch (e) {
            console.error('JSON parse error:', e);
            console.error('Response text:', text);
            messageDiv.className = 'message error';
            messageDiv.textContent = 'Server error. Check console for details.';
            return;
        }
        
        if (data.success) {
            messageDiv.className = 'message success';
            messageDiv.style.display = 'block';
            
            // Store user info in sessionStorage for debugging
            sessionStorage.setItem('user_id', data.user_id);
            sessionStorage.setItem('username', data.username);
            
            // Check if user is admin
            if (data.is_admin == 1) {
                messageDiv.textContent = '✓ Admin login successful! Redirecting to Admin Panel...';
                setTimeout(() => {
                    window.location.href = 'admin.html';
                }, 1000);
            } else {
                messageDiv.textContent = '✓ Login successful! Welcome back!';
                setTimeout(() => {
                    window.location.href = 'chat.html';
                }, 1000);
            }
        } else {
            messageDiv.className = 'message error';
            messageDiv.style.display = 'block';
            
            // Better error messages
            if (data.message && data.message.toLowerCase().includes('user not found')) {
                messageDiv.innerHTML = '✗ User not found! <a href="register.html" style="color: #c33; text-decoration: underline;">Please register now</a>';
            } else if (data.message && data.message.toLowerCase().includes('password')) {
                messageDiv.textContent = '✗ Incorrect password. Please try again.';
            } else {
                messageDiv.textContent = '✗ ' + (data.message || 'Login failed. Please check your credentials.');
            }
            
            console.error('Login failed:', data);
        }
    } catch (error) {
        console.error('Login error:', error);
        messageDiv.className = 'message error';
        messageDiv.textContent = 'Error: ' + error.message + '. Check browser console (F12).';
    }
});
