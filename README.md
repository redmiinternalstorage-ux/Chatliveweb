# 💬 Complete Chat System

A feature-rich, real-time chat system with admin panel, file sharing, profile management, and Excel export capabilities.

![Version](https://img.shields.io/badge/version-3.0-blue)
![PHP](https://img.shields.io/badge/PHP-7.4+-purple)
![MySQL](https://img.shields.io/badge/MySQL-5.7+-orange)

## ✨ Features

### 👤 User Features
- ✅ User registration and login
- ✅ Real-time one-to-one messaging
- ✅ Online/offline status indicators
- ✅ Last seen timestamps
- ✅ Unread message badges
- ✅ User search functionality
- ✅ Profile management (edit username, name, bio, picture)
- ✅ Photo sharing in chat
- ✅ Browser notifications for new messages
- ✅ Sound alerts
- ✅ Message read receipts
- ✅ Instagram-style message interface

### 🛡️ Admin Features
- ✅ Comprehensive dashboard with statistics
- ✅ User management (view, monitor, delete)
- ✅ Message monitoring (view all conversations)
- ✅ Activity logs with IP tracking
- ✅ **Excel export** (users, messages, activity logs)
- ✅ Admin password management
- ✅ Real-time stats updates

### 📁 File Sharing
- ✅ Photo/image upload and sharing
- ✅ Image preview in chat
- ✅ Secure file storage
- ✅ File type validation

### 🔒 Security
- ✅ Password hashing (bcrypt)
- ✅ Session management
- ✅ SQL injection prevention
- ✅ XSS protection
- ✅ Admin access control
- ✅ Activity logging

## 🚀 Quick Start

### 1. Database Setup
```sql
-- Create database
CREATE DATABASE chat_system;

-- Import schema
mysql -u root -p chat_system < database.sql

-- Apply updates
mysql -u root -p chat_system < update_database.sql
```

### 2. Configure Database
Edit `config.php`:
```php
define('DB_HOST', 'localhost');
define('DB_USER', 'root');
define('DB_PASS', '');
define('DB_NAME', 'chat_system');
```

### 3. Create Upload Folders
Open in browser:
```
http://localhost/your-project/setup_profile_feature.php
```
This will automatically create all required folders.

### 4. Start Using
```
http://localhost/your-project/index.html
```

## 👥 Default Account

### Admin Account
- **Username**: `admin`
- **Password**: `admin.123`

### Regular Users
- No demo users included
- Users must register through `register.html`
- Registration is open for all users

## 📂 File Structure

```
chat-system/
├── 📄 Core Files
│   ├── index.html              # Login page
│   ├── register.html           # Registration page
│   ├── chat.html              # Main chat interface
│   ├── admin.html             # Admin panel
│   └── style.css              # All styling
│
├── 🔧 PHP Backend
│   ├── config.php             # Database config
│   ├── login.php              # Login handler
│   ├── register.php           # Registration handler
│   ├── api.php               # User API
│   ├── admin_api.php         # Admin API
│   ├── upload_file.php       # File upload
│   ├── export_data.php       # Excel export
│   └── check_session.php     # Session validation
│
├── 📜 JavaScript
│   ├── login.js              # Login functionality
│   ├── register.js           # Registration
│   ├── chat.js              # Chat functionality
│   └── admin.js             # Admin panel
│
├── 🗄️ Database
│   ├── database.sql          # Main schema
│   └── update_database.sql   # Schema updates
│
├── 🛠️ Setup & Testing
│   ├── setup_profile_feature.php
│   ├── test_profile.php
│   ├── test_export.php
│   ├── debug_export.html
│   └── create_folders.php
│
└── 📚 Documentation
    ├── README.md
    ├── COMPLETE_FEATURE_LIST.md
    ├── EXCEL_EXPORT_GUIDE.md
    ├── PROFILE_UPDATE_GUIDE.md
    └── [Many more guides...]
```

## 🎯 How to Use

### For Users:
1. **Register**: Create account at `register.html`
2. **Login**: Login at `index.html`
3. **Chat**: Select user from list and start chatting
4. **Profile**: Click "My Profile" to edit your profile
5. **Share**: Click camera icon to share photos

### For Admin:
1. **Login**: Use admin credentials
2. **Dashboard**: View statistics on admin panel
3. **Monitor**: Check Users, Messages, Activity tabs
4. **Export**: Go to Settings tab → Export Data section
5. **Manage**: Change admin password in Settings

## 📊 Excel Export Feature

### Location:
**Admin Panel → Settings Tab → Export Data to Excel**

### What Can Be Exported:
1. **Users Data** - All user information with summary
2. **Messages Data** - All messages with statistics
3. **Activity Logs** - All activities with breakdown

### File Format:
- Format: Microsoft Excel (.xls)
- Includes: Data tables + Summary statistics
- Compatible: Excel, Google Sheets, LibreOffice

### How to Export:
1. Login as admin
2. Click "Settings" tab
3. Scroll to "Export Data to Excel" section
4. Click desired export button
5. File downloads automatically

## 🔧 API Endpoints

### User APIs (`api.php`)
```
GET  ?action=get_users              # Get all users
GET  ?action=get_messages&user_id=X # Get messages
POST ?action=send_message           # Send message
POST ?action=update_profile         # Update profile
POST ?action=change_password        # Change password
GET  ?action=get_profile&user_id=X  # Get profile
GET  ?action=get_new_messages       # Get new messages
```

### Admin APIs (`admin_api.php`)
```
GET  ?action=get_all_users          # Get all users
GET  ?action=get_all_messages       # Get all messages
GET  ?action=get_activity_logs      # Get activity logs
GET  ?action=get_stats              # Get statistics
POST ?action=delete_user            # Delete user
POST ?action=change_admin_password  # Change admin password
```

### Export API (`export_data.php`)
```
GET  ?type=users                    # Export users to Excel
GET  ?type=messages                 # Export messages to Excel
GET  ?type=activity                 # Export activity to Excel
```

## 🗄️ Database Schema

### `users` Table
```sql
- id (INT, PRIMARY KEY)
- username (VARCHAR, UNIQUE)
- password (VARCHAR, HASHED)
- full_name (VARCHAR)
- email (VARCHAR)
- bio (TEXT)
- profile_image (VARCHAR)
- is_admin (BOOLEAN)
- is_online (BOOLEAN)
- last_seen (DATETIME)
- created_at (TIMESTAMP)
```

### `messages` Table
```sql
- id (INT, PRIMARY KEY)
- sender_id (INT, FOREIGN KEY)
- receiver_id (INT, FOREIGN KEY)
- message (TEXT)
- message_type (ENUM: text, image, document)
- file_path (VARCHAR)
- is_read (BOOLEAN)
- created_at (TIMESTAMP)
```

### `activity_logs` Table
```sql
- id (INT, PRIMARY KEY)
- user_id (INT, FOREIGN KEY)
- activity_type (VARCHAR)
- activity_details (TEXT)
- ip_address (VARCHAR)
- created_at (TIMESTAMP)
```

## 🐛 Troubleshooting

### Export Not Working?
**Solution**: Clear browser cache
```
1. Press Ctrl + Shift + Delete
2. Clear cache and cookies
3. Hard refresh (Ctrl + F5)
4. Go to Settings tab
```
📖 **Guide**: `FIX_EXPORT_NOT_WORKING.txt`

### Profile Not Working?
**Solution**: Run setup script
```
http://localhost/your-project/setup_profile_feature.php
```
📖 **Guide**: `FIX_PROFILE_ISSUE.txt`

### File Upload Failing?
**Solution**: Check folder permissions
```
chmod 777 uploads/
chmod 777 uploads/profiles/
chmod 777 uploads/images/
```
📖 **Guide**: `FILE_SHARING_COMPLETE_GUIDE.md`

### Login Issues?
**Solution**: Reset passwords
```
http://localhost/your-project/create_user.php
```

## 🧪 Testing Tools

### Profile Feature Test
```
http://localhost/your-project/test_profile.php
```
Checks: Database, folders, permissions, profile data

### Export Feature Test
```
http://localhost/your-project/test_export.php
```
Checks: Export functionality, file downloads

### Export Debug Tool
```
http://localhost/your-project/debug_export.html
```
Interactive: Step-by-step debugging

## 💻 Requirements

- **PHP**: 7.4 or higher
- **MySQL**: 5.7 or higher
- **Web Server**: Apache/Nginx
- **Browser**: Chrome, Firefox, Safari, Edge (latest versions)

## 🌐 Browser Support

| Browser | Version | Status |
|---------|---------|--------|
| Chrome  | Latest  | ✅ Fully Supported |
| Firefox | Latest  | ✅ Fully Supported |
| Safari  | Latest  | ✅ Fully Supported |
| Edge    | Latest  | ✅ Fully Supported |

## 📚 Documentation

- **Complete Feature List**: `COMPLETE_FEATURE_LIST.md`
- **Excel Export Guide**: `EXCEL_EXPORT_GUIDE.md`
- **Profile Management**: `PROFILE_UPDATE_GUIDE.md`
- **File Sharing Guide**: `FILE_SHARING_COMPLETE_GUIDE.md`
- **Troubleshooting**: Various `FIX_*.txt` files

## 🔐 Security Best Practices

1. Change admin password after installation
2. Use strong passwords for all accounts
3. Keep PHP and MySQL updated
4. Regular database backups
5. Monitor activity logs regularly
6. Export data periodically for backup

## 📈 Statistics

- **Total Features**: 50+
- **Total Files**: 100+
- **Lines of Code**: 10,000+
- **Documentation Pages**: 30+

## 🎉 Latest Updates (v3.0)

- ✅ Excel export feature in Settings tab
- ✅ Profile picture upload
- ✅ Username change option
- ✅ Enhanced admin panel
- ✅ Comprehensive documentation
- ✅ Debug and testing tools

## 📝 License

MIT License - Feel free to use and modify

## 🆘 Support

For issues and questions:
1. Check documentation files
2. Use debug tools
3. Check browser console (F12)
4. Review troubleshooting guides

## 🎊 Credits

Built with ❤️ using:
- PHP
- MySQL
- JavaScript
- HTML5
- CSS3

---

**Enjoy your complete chat system!** 💬✨

For complete feature documentation, see `COMPLETE_FEATURE_LIST.md`
