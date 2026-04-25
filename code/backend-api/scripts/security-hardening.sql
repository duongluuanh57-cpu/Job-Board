-- MySQL Security Hardening Script
-- Run this script to improve database security

-- ============================================
-- 1. Remove Anonymous Users
-- ============================================
DELETE FROM mysql.user WHERE user = '';
FLUSH PRIVILEGES;

-- ============================================
-- 2. Disable Remote Root Login
-- ============================================
UPDATE mysql.user SET host = 'localhost' WHERE user = 'root' AND host != 'localhost';
FLUSH PRIVILEGES;

-- ============================================
-- 3. Install Password Validation Plugin
-- ============================================
-- Note: This may fail if the plugin is already installed or not available
-- INSTALL PLUGIN validate_password SONAME 'validate_password.so';

-- ============================================
-- 4. Configure Password Policy
-- ============================================
-- Uncomment and adjust these settings as needed
-- SET GLOBAL validate_password.length = 8;
-- SET GLOBAL validate_password.mixed_case_count = 1;
-- SET GLOBAL validate_password.number_count = 1;
-- SET GLOBAL validate_password.special_char_count = 1;
-- SET GLOBAL validate_password.policy = 'MEDIUM';

-- ============================================
-- 5. Enable SSL/TLS (requires server configuration)
-- ============================================
-- Add to my.cnf:
-- [mysqld]
-- ssl-ca=/path/to/ca.pem
-- ssl-cert=/path/to/server-cert.pem
-- ssl-key=/path/to/server-key.pem
-- require_secure_transport=ON

-- ============================================
-- 6. Create Application User with Limited Privileges
-- ============================================
-- Replace 'app_user' and 'strong_password' with your values
-- CREATE USER 'app_user'@'localhost' IDENTIFIED BY 'strong_password';
-- GRANT SELECT, INSERT, UPDATE, DELETE ON your_database.* TO 'app_user'@'localhost';
-- FLUSH PRIVILEGES;

-- ============================================
-- 7. Enable Audit Logging (requires plugin)
-- ============================================
-- INSTALL PLUGIN audit_log SONAME 'audit_log.so';
-- SET GLOBAL audit_log_policy = 'ALL';
-- SET GLOBAL audit_log_format = 'JSON';

-- ============================================
-- 8. Set Password Expiration Policy
-- ============================================
-- SET GLOBAL default_password_lifetime = 90; -- Expire passwords after 90 days

-- ============================================
-- 9. Limit Failed Login Attempts
-- ============================================
-- ALTER USER 'app_user'@'localhost' FAILED_LOGIN_ATTEMPTS 3 PASSWORD_LOCK_TIME 2;

-- ============================================
-- 10. Review and Remove Unnecessary Privileges
-- ============================================
-- SELECT user, host, Grant_priv, Super_priv FROM mysql.user;
-- REVOKE ALL PRIVILEGES ON *.* FROM 'user'@'host';

-- ============================================
-- Verification Queries
-- ============================================

-- Check for anonymous users
SELECT user, host FROM mysql.user WHERE user = '';

-- Check for remote root access
SELECT user, host FROM mysql.user WHERE user = 'root' AND host != 'localhost';

-- Check for users without passwords
SELECT user, host FROM mysql.user WHERE authentication_string = '' OR authentication_string IS NULL;

-- Check SSL status
SHOW VARIABLES LIKE 'have_ssl';

-- Check password validation plugin
SELECT PLUGIN_NAME FROM information_schema.PLUGINS WHERE PLUGIN_NAME = 'validate_password';

-- Check all users and their privileges
SELECT user, host, authentication_string FROM mysql.user;

-- Check password policy settings
SHOW VARIABLES LIKE 'validate_password%';
