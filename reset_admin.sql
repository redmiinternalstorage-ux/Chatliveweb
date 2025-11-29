-- Reset Admin User with Password 123456
-- Run this in phpMyAdmin SQL tab

USE chat_system;

-- Delete existing admin if any
DELETE FROM users WHERE username = 'admin';

-- Insert admin with password 123456
-- This hash is pre-generated for password '123456'
INSERT INTO users (username, password, full_name, is_admin, is_online, last_seen) 
VALUES ('admin', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Administrator', 1, 0, NOW());

-- Verify admin was created
SELECT id, username, full_name, is_admin FROM users WHERE username = 'admin';
