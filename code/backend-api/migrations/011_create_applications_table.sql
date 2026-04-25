-- ============================================================================
-- Migration: 011_create_applications_table
-- Description: Create applications table for job applications
-- Author: System
-- Date: 2024-01-20
-- ============================================================================

-- APPLICATIONS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS applications (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  job_id BIGINT UNSIGNED NOT NULL COMMENT 'Job being applied to',
  user_id BIGINT UNSIGNED NOT NULL COMMENT 'User applying for job',
  
  -- Application Details
  cover_letter TEXT COMMENT 'Cover letter from applicant',
  resume_url VARCHAR(500) COMMENT 'URL to uploaded resume',
  status ENUM('pending', 'reviewing', 'shortlisted', 'interviewed', 'offered', 'rejected', 'withdrawn') 
    DEFAULT 'pending' COMMENT 'Application status',
  
  -- Employer Review
  employer_notes TEXT COMMENT 'Internal notes from employer',
  reviewed_by BIGINT UNSIGNED COMMENT 'Admin/Employer user ID who reviewed',
  reviewed_at TIMESTAMP NULL COMMENT 'When application was reviewed',
  
  -- Timestamps
  applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'When user applied',
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  -- Prevent duplicate applications
  UNIQUE KEY unique_user_job (user_id, job_id),
  
  INDEX idx_job_id (job_id),
  INDEX idx_user_id (user_id),
  INDEX idx_status (status),
  INDEX idx_applied_at (applied_at),
  INDEX idx_reviewed_by (reviewed_by),
  
  FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
COMMENT='Applications table - job applications from users';

-- ============================================================================
-- Rollback SQL (for reference)
-- ============================================================================
-- DROP TABLE IF EXISTS applications;
