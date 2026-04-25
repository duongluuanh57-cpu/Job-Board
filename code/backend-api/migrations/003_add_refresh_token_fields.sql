-- Migration: 003_add_refresh_token_fields
-- Description: Add refresh token support and fix schema inconsistencies
-- Date: 2025-01-15

-- ============================================================================
-- ADD REFRESH TOKEN FIELDS
-- ============================================================================

-- Add refresh token fields
ALTER TABLE users
  ADD COLUMN refresh_token TEXT NULL COMMENT 'Hashed refresh token',
  ADD COLUMN refresh_token_expires_at TIMESTAMP NULL COMMENT 'Refresh token expiration time';

-- ============================================================================
-- FIX ROLE FIELD (VARCHAR to ENUM)
-- ============================================================================

-- Change role from VARCHAR to ENUM for better data integrity
ALTER TABLE users
  MODIFY COLUMN role ENUM('user', 'employer', 'admin', 'subadmin') NOT NULL DEFAULT 'user' 
  COMMENT 'User role: user, employer, admin, subadmin';

-- ============================================================================
-- ADD MISSING INDEXES
-- ============================================================================

-- Add index for role (for filtering by role)
CREATE INDEX idx_users_role ON users(role);

-- Add index for deleted_at (for soft delete queries)
CREATE INDEX idx_users_deleted_at ON users(deleted_at);

-- Add index for email_verified_at (for filtering verified users)
CREATE INDEX idx_users_email_verified_at ON users(email_verified_at);

-- ============================================================================
-- RENAME email_verified_at to match boolean pattern (optional)
-- ============================================================================
-- Note: Keeping email_verified_at as TIMESTAMP is actually better than BOOLEAN
-- because it stores WHEN the email was verified, not just IF it was verified.
-- This is more useful for auditing and analytics.

-- If you want to add a computed column for boolean check:
-- ALTER TABLE users ADD COLUMN email_verified BOOLEAN 
--   GENERATED ALWAYS AS (email_verified_at IS NOT NULL) STORED;

-- ============================================================================
-- RECORD MIGRATION
-- ============================================================================

INSERT INTO schema_versions (version, description)
VALUES ('003', 'Add refresh token fields, fix role ENUM, add missing indexes');

-- ============================================================================
-- VERIFICATION QUERIES
-- ============================================================================

-- Verify table structure
-- DESCRIBE users;

-- Verify indexes
-- SHOW INDEX FROM users;

-- ============================================================================
-- ROLLBACK (if needed)
-- ============================================================================

-- To rollback this migration:
-- ALTER TABLE users DROP COLUMN refresh_token;
-- ALTER TABLE users DROP COLUMN refresh_token_expires_at;
-- ALTER TABLE users MODIFY COLUMN role VARCHAR(20) NOT NULL DEFAULT 'user';
-- DROP INDEX idx_users_role ON users;
-- DROP INDEX idx_users_deleted_at ON users;
-- DROP INDEX idx_users_email_verified_at ON users;
-- DELETE FROM schema_versions WHERE version = '003';
