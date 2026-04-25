-- ============================================================================
-- Migration: 008_create_jobs_table
-- Description: Create jobs table for job postings
-- Author: System
-- Date: 2024-01-20
-- ============================================================================

-- JOBS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS jobs (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  company_id BIGINT UNSIGNED NOT NULL COMMENT 'Company posting this job',
  title VARCHAR(255) NOT NULL COMMENT 'Job title',
  slug VARCHAR(255) UNIQUE NOT NULL COMMENT 'URL-friendly slug',
  description TEXT NOT NULL COMMENT 'Job description',
  requirements TEXT COMMENT 'Job requirements',
  benefits TEXT COMMENT 'Job benefits',
  
  -- Salary Information
  salary_min DECIMAL(12,2) COMMENT 'Minimum salary',
  salary_max DECIMAL(12,2) COMMENT 'Maximum salary',
  salary_currency VARCHAR(3) DEFAULT 'VND' COMMENT 'Currency code',
  salary_period ENUM('hour', 'day', 'month', 'year') DEFAULT 'month' COMMENT 'Salary period',
  salary_negotiable BOOLEAN DEFAULT FALSE COMMENT 'Is salary negotiable',
  
  -- Location
  location VARCHAR(255) NOT NULL COMMENT 'Job location',
  work_type ENUM('onsite', 'remote', 'hybrid') DEFAULT 'onsite' COMMENT 'Work arrangement',
  
  -- Experience Requirements
  experience_min INT COMMENT 'Minimum years of experience',
  experience_max INT COMMENT 'Maximum years of experience',
  experience_level ENUM('fresher', 'junior', 'middle', 'senior', 'all') DEFAULT 'all' COMMENT 'Experience level',
  
  -- Job Details
  job_type ENUM('full-time', 'part-time', 'contract', 'internship') DEFAULT 'full-time' COMMENT 'Employment type',
  positions_available INT DEFAULT 1 COMMENT 'Number of positions',
  deadline DATE COMMENT 'Application deadline',
  
  -- Status & Badges
  status ENUM('draft', 'published', 'closed', 'expired') DEFAULT 'draft' COMMENT 'Job status',
  badge ENUM('hot', 'new', 'urgent') NULL COMMENT 'Job badge for highlighting',
  
  -- Analytics
  views_count INT DEFAULT 0 COMMENT 'Number of views',
  applications_count INT DEFAULT 0 COMMENT 'Number of applications',
  
  -- Timestamps
  published_at TIMESTAMP NULL COMMENT 'When job was published',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP NULL COMMENT 'Soft delete timestamp',
  
  -- Indexes
  INDEX idx_company_id (company_id),
  INDEX idx_slug (slug),
  INDEX idx_status (status),
  INDEX idx_location (location),
  INDEX idx_experience_level (experience_level),
  INDEX idx_salary_range (salary_min, salary_max),
  INDEX idx_published_at (published_at),
  INDEX idx_deadline (deadline),
  INDEX idx_deleted_at (deleted_at),
  FULLTEXT idx_search (title, description),
  
  FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
COMMENT='Jobs table - job postings from companies';

-- ============================================================================
-- Rollback SQL (for reference)
-- ============================================================================
-- DROP TABLE IF EXISTS jobs;
