-- ============================================================================
-- Migration: 016_advanced_indexing_phase1
-- Description: Implement Phase 1 of MySQL Advanced Plan - Advanced Indexing
-- Author: Antigravity
-- Date: 2026-04-24
-- ============================================================================

-- 1. Composite Indexes (Equality -> Range -> Sort)
-- ============================================================================

-- Optimize job listings: WHERE status = ? ORDER BY published_at DESC
CREATE INDEX idx_jobs_status_published_at ON jobs(status, published_at DESC);

-- Optimize application management: WHERE job_id = ? AND status = ? ORDER BY applied_at DESC
CREATE INDEX idx_applications_job_status_date ON applications(job_id, status, applied_at DESC);

-- Optimize user activity tracking: WHERE user_id = ? AND activity_type = ? ORDER BY created_at DESC
CREATE INDEX idx_user_activity_type_date ON user_activity(user_id, activity_type, created_at DESC);

-- Optimize notification list: WHERE user_id = ? AND is_read = ? ORDER BY created_at DESC
-- Note: idx_user_unread already exists but we'll ensure a consistent one for general reads
CREATE INDEX idx_notifications_user_read_created ON notifications(user_id, is_read, created_at DESC);


-- 2. Prefix Indexes for Long Strings (Reduce index size)
-- ============================================================================

-- Job locations can be long, but first 50 chars are usually enough for indexing
CREATE INDEX idx_jobs_location_prefix ON jobs(location(50));

-- Search queries can be long, 100 chars covers most distinct searches
-- Replaces or supplements existing idx_search_query
CREATE INDEX idx_search_history_query_prefix_100 ON search_history(search_query(100));


-- 3. Functional Indexes (MySQL 8.0+)
-- ============================================================================

-- Case-insensitive email search (extremely common for login/profile lookup)
ALTER TABLE users ADD INDEX idx_users_email_lower ((LOWER(email)));

-- Date-based job reports: GROUP BY DATE(published_at)
ALTER TABLE jobs ADD INDEX idx_jobs_published_date ((DATE(published_at)));

-- JSON field extraction for search filters (Optimizing common salary range filters)
ALTER TABLE search_history ADD INDEX idx_search_filters_salary_min ((CAST(filters->>'$.salary_min' AS UNSIGNED)));


-- ============================================================================
-- Record this migration
-- ============================================================================
INSERT INTO schema_versions (version, description) 
VALUES ('016', 'Advanced Indexing Phase 1 - Composite, Prefix, and Functional Indexes');
