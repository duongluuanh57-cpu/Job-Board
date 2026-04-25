-- ============================================================================
-- Migration: 009_create_job_skills_table
-- Description: Create job_skills junction table (Many-to-Many: jobs <-> skills)
-- Author: System
-- Date: 2024-01-20
-- ============================================================================

-- JOB_SKILLS TABLE (Junction Table)
-- ============================================================================
CREATE TABLE IF NOT EXISTS job_skills (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  job_id BIGINT UNSIGNED NOT NULL COMMENT 'Job ID',
  skill_id INT UNSIGNED NOT NULL COMMENT 'Skill ID',
  is_required BOOLEAN DEFAULT TRUE COMMENT 'Is this skill required or preferred',
  proficiency_level ENUM('beginner', 'intermediate', 'advanced', 'expert') DEFAULT 'intermediate' COMMENT 'Required proficiency level',
  
  -- Prevent duplicate job-skill pairs
  UNIQUE KEY unique_job_skill (job_id, skill_id),
  
  INDEX idx_job_id (job_id),
  INDEX idx_skill_id (skill_id),
  
  FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE,
  FOREIGN KEY (skill_id) REFERENCES skills(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
COMMENT='Job Skills junction table - links jobs with required skills';

-- ============================================================================
-- Rollback SQL (for reference)
-- ============================================================================
-- DROP TABLE IF EXISTS job_skills;
