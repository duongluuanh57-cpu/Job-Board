-- ============================================================================
-- Migration: 010_create_job_categories_table
-- Description: Create job_categories junction table (Many-to-Many: jobs <-> categories)
-- Author: System
-- Date: 2024-01-20
-- ============================================================================

-- JOB_CATEGORIES TABLE (Junction Table)
-- ============================================================================
CREATE TABLE IF NOT EXISTS job_categories (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  job_id BIGINT UNSIGNED NOT NULL COMMENT 'Job ID',
  category_id INT UNSIGNED NOT NULL COMMENT 'Category ID',
  
  -- Prevent duplicate job-category pairs
  UNIQUE KEY unique_job_category (job_id, category_id),
  
  INDEX idx_job_id (job_id),
  INDEX idx_category_id (category_id),
  
  FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE,
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
COMMENT='Job Categories junction table - links jobs with categories/industries';

-- ============================================================================
-- Rollback SQL (for reference)
-- ============================================================================
-- DROP TABLE IF EXISTS job_categories;
