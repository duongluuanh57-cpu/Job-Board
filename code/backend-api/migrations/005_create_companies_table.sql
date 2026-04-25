-- ============================================================================
-- Migration: 005_create_companies_table
-- Description: Create companies table for employer company information
-- Author: System
-- Date: 2024-01-20
-- ============================================================================

-- COMPANIES TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS companies (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL COMMENT 'Company name',
  slug VARCHAR(255) UNIQUE NOT NULL COMMENT 'URL-friendly slug',
  logo_url VARCHAR(500) COMMENT 'Company logo URL',
  description TEXT COMMENT 'Company description',
  website VARCHAR(255) COMMENT 'Company website',
  industry VARCHAR(100) COMMENT 'Industry/sector',
  company_size ENUM('1-10', '11-50', '51-200', '201-500', '501-1000', '1000+') COMMENT 'Number of employees',
  location VARCHAR(255) COMMENT 'Company location',
  email VARCHAR(255) COMMENT 'Company contact email',
  phone VARCHAR(20) COMMENT 'Company contact phone',
  created_by BIGINT UNSIGNED COMMENT 'User ID of employer who created this company',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP NULL COMMENT 'Soft delete timestamp',
  
  INDEX idx_slug (slug),
  INDEX idx_industry (industry),
  INDEX idx_created_by (created_by),
  INDEX idx_deleted_at (deleted_at),
  
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
COMMENT='Companies table - stores employer company information';

-- ============================================================================
-- Rollback SQL (for reference)
-- ============================================================================
-- DROP TABLE IF EXISTS companies;
