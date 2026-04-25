-- Migration: 004_create_blocked_ips_table
-- Description: Create blocked_ips table for persistent IP blocking
-- Date: 2025-01-15

-- ============================================================================
-- BLOCKED IPS TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS blocked_ips (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  ip VARCHAR(45) NOT NULL COMMENT 'IPv4 or IPv6 address',
  reason VARCHAR(255) NULL COMMENT 'Reason for blocking',
  blocked_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'When IP was blocked',
  expires_at TIMESTAMP NULL COMMENT 'When block expires (NULL = permanent)',
  is_permanent BOOLEAN NOT NULL DEFAULT FALSE COMMENT 'Is this a permanent block',
  blocked_by VARCHAR(100) NULL COMMENT 'Who/what blocked this IP (admin, system, etc)',
  
  -- Constraints
  CONSTRAINT uk_blocked_ips_ip UNIQUE (ip),
  
  -- Indexes
  INDEX idx_blocked_ips_expires_at (expires_at),
  INDEX idx_blocked_ips_is_permanent (is_permanent)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- RECORD MIGRATION
-- ============================================================================

INSERT INTO schema_versions (version, description)
VALUES ('004', 'Create blocked_ips table for persistent IP blocking');

-- ============================================================================
-- VERIFICATION QUERIES
-- ============================================================================

-- Verify table structure
-- DESCRIBE blocked_ips;

-- Verify indexes
-- SHOW INDEX FROM blocked_ips;

-- ============================================================================
-- ROLLBACK (if needed)
-- ============================================================================

-- To rollback this migration:
-- DROP TABLE IF EXISTS blocked_ips;
-- DELETE FROM schema_versions WHERE version = '004';
