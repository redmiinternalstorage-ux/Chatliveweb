document.getElementById('registerForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirm_password').value;
    const fullName = document.getElementById('full_name').value.trim();
    const bio = document.getElementById('bio').value.trim();
    const messageDiv = document.getElementById('registerMessage');
    
    // Validation
    if (password !== confirmPassword) {
        messageDiv.className = 'message error';
        messageDiv.textContent = 'Passwords do not match!';
        return;
    }
    
    if (password.length < 6) {
        messageDiv.className = 'message error';
        messageDiv.textContent = 'Password must be at least 6 characters!';
        return;
    }
    
    if (username.length < 3) {
        messageDiv.className = 'message error';
        messageDiv.textContent = 'Username must be at least 3 characters!';
        return;
    }
    
    // Show loading
    messageDiv.className = 'message';
    messageDiv.textContent = 'Creating account...';
    
    try {
        const formData = new FormData();
        formData.append('username', username);
        formData.append('password', password);
        formData.append('full_name', fullName);
        formData.append('bio', bio);
        
        const response = await fetch('register.php', {
            method: 'POST',
            body: formData
        });
        
        const text = await response.text();
        console.log('Server response:', text);
        
        let data;
        try {
            data = JSON.parse(text);
        } catch (e) {
            console.error('JSON parse error:', e);
            messageDiv.className = 'message error';
            messageDiv.textContent = 'Server error. Please try again.';
            return;
        }
        
        if (data.success) {
            messageDiv.className = 'message success';
            messageDiv.textContent = 'Account created! Redirecting to login...';
            
            setTimeout(() => {
                window.location.href = 'index.php';
            }, 2000);
        } else {
            messageDiv.className = 'message error';
            messageDiv.textContent = data.message || 'Registration failed';
        }
    } catch (error) {
        console.error('Registration error:', error);
        messageDiv.className = 'message error';
        messageDiv.textContent = 'Error: ' + error.message;
    }
});

// Real-time username validation
document.getElementById('username').addEventListener('input', function(e) {
    const username = e.target.value;
    const regex = /^[a-zA-Z0-9_]+$/;
    
    if (username && !regex.test(username)) {
        e.target.setCustomValidity('Only letters, numbers, and underscores allowed');
    } else {
        e.target.setCustomValidity('');
    }
});

// Password match validation
document.getElementById('confirm_password').addEventListener('input', function(e) {
    const password = document.getElementById('password').value;
    const confirmPassword = e.target.value;
    
    if (confirmPassword && password !== confirmPassword) {
        e.target.setCustomValidity('Passwords do not match');
    } else {
        e.target.setCustomValidity('');
    }
});
