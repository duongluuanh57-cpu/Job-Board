-- ============================================================================
-- Migration: 014_create_analytics_tables
-- Description: Create analytics tables for tracking user behavior and job performance
-- Author: System
-- Date: 2026-04-22
-- ============================================================================

-- SEARCH HISTORY TABLE
CREATE TABLE IF NOT EXISTS search_history (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NULL COMMENT 'User who performed search (NULL for anonymous)',
  search_query VARCHAR(500) NOT NULL COMMENT 'Search query text',
  search_type ENUM('keyword', 'location', 'company', 'advanced') DEFAULT 'keyword' COMMENT 'Type of search',
  filters JSON COMMENT 'Applied filters (salary, experience, etc.)',
  results_count INT DEFAULT 0 COMMENT 'Number of results returned',
  clicked_job_id BIGINT UNSIGNED NULL COMMENT 'Job clicked from results',
  session_id VARCHAR(100) COMMENT 'Session identifier',
  ip_address VARCHAR(45) COMMENT 'User IP address',
  user_agent TEXT COMMENT 'User agent string',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_user_id (user_id),
  INDEX idx_search_query (search_query(255)),
  INDEX idx_search_type (search_type),
  INDEX idx_clicked_job_id (clicked_job_id),
  INDEX idx_session_id (session_id),
  INDEX idx_created_at (created_at),
  
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (clicked_job_id) REFERENCES jobs(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- JOB VIEWS TABLE
CREATE TABLE IF NOT EXISTS job_views (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  job_id BIGINT UNSIGNED NOT NULL COMMENT 'Job being viewed',
  user_id BIGINT UNSIGNED NULL COMMENT 'User viewing (NULL for anonymous)',
  session_id VARCHAR(100) COMMENT 'Session identifier',
  ip_address VARCHAR(45) COMMENT 'User IP address',
  referrer VARCHAR(500) COMMENT 'Referrer URL',
  user_agent TEXT COMMENT 'User agent string',
  view_duration INT COMMENT 'Time spent viewing (seconds)',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_job_id (job_id),
  INDEX idx_user_id (user_id),
  INDEX idx_session_id (session_id),
  INDEX idx_created_at (created_at),
  
  FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- JOB PERFORMANCE TABLE
CREATE TABLE IF NOT EXISTS job_performance (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  job_id BIGINT UNSIGNED NOT NULL COMMENT 'Job being tracked',
  date DATE NOT NULL COMMENT 'Date of metrics',
  views_total INT DEFAULT 0,
  views_unique INT DEFAULT 0,
  applications_count INT DEFAULT 0,
  saves_count INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  UNIQUE KEY unique_job_date (job_id, date),
  FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- USER ACTIVITY TABLE
CREATE TABLE IF NOT EXISTS user_activity (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  activity_type ENUM('search', 'view', 'apply', 'save', 'share', 'login', 'profile_update') NOT NULL,
  entity_type ENUM('job', 'company', 'user', 'application') NULL,
  entity_id BIGINT UNSIGNED NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_user_id (user_id),
  INDEX idx_created_at (created_at),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- POPULAR SEARCHES TABLE
CREATE TABLE IF NOT EXISTS popular_searches (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  search_query VARCHAR(500) NOT NULL,
  search_count INT DEFAULT 1,
  last_searched_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY unique_query (search_query(255))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Record this migration
INSERT INTO schema_versions (version, description) 
VALUES ('014', 'Create analytics tables for tracking user behavior');
