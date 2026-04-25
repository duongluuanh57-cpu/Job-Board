-- ============================================================================
-- Migration: 012_create_saved_jobs_table
-- Description: Create saved_jobs table for users to bookmark jobs
-- Author: System
-- Date: 2024-01-20
-- ============================================================================

-- SAVED_JOBS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS saved_jobs (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL COMMENT 'User who saved the job',
  job_id BIGINT UNSIGNED NOT NULL COMMENT 'Job that was saved',
  saved_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'When job was saved',
  
  -- Prevent duplicate saves
  UNIQUE KEY unique_user_saved_job (user_id, job_id),
  
  INDEX idx_user_id (user_id),
  INDEX idx_job_id (job_id),
  INDEX idx_saved_at (saved_at),
  
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
COMMENT='Saved Jobs table - users bookmark jobs for later';

-- ============================================================================
-- Rollback SQL (for reference)
-- ============================================================================
-- DROP TABLE IF EXISTS saved_jobs;
