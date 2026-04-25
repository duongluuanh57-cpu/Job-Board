-- ============================================================================
-- Migration: 018_advanced_json_fts_phase3
-- Description: JSON optimization and Full-Text Search cleanup
-- Author: Antigravity
-- Date: 2026-04-24
-- ============================================================================

-- 1. Optimize User Activity with JSON Metadata
ALTER TABLE user_activity ADD COLUMN metadata JSON NULL COMMENT 'Flexible activity metadata' AFTER entity_id;

-- 2. Optimize Search History with Generated Columns for common filters
ALTER TABLE search_history 
ADD COLUMN min_salary DECIMAL(10, 2) AS (CAST(filters->>'$.minSalary' AS DECIMAL(10,2))) STORED,
ADD COLUMN max_salary DECIMAL(10, 2) AS (CAST(filters->>'$.maxSalary' AS DECIMAL(10,2))) STORED,
ADD COLUMN job_type VARCHAR(50) AS (filters->>'$.jobType') STORED;

-- Index the generated columns for fast filtering
CREATE INDEX idx_search_history_salary ON search_history(min_salary, max_salary);
CREATE INDEX idx_search_history_type ON search_history(job_type);

-- 3. Cleanup and Consolidate Jobs FTS Indexes
-- Standing alone FTS for location to support separate filtering
CREATE FULLTEXT INDEX idx_jobs_location_fts ON jobs(location);
-- Standard FTS for title and description for keyword search
CREATE FULLTEXT INDEX idx_jobs_title_desc_fts ON jobs(title, description);

DROP INDEX idx_search ON jobs;
-- idx_jobs_search already contains (title, description, location) which is more comprehensive

-- 4. Add Multi-valued Index for Skill tags in Jobs (if skills are stored as JSON)
-- Currently jobs don't have a JSON skills column, they use a junction table.
-- But let's add an 'attributes' JSON column to jobs for future extensibility as planned.
ALTER TABLE jobs ADD COLUMN attributes JSON NULL AFTER description;

-- Example: Indexing a JSON array of tags if it existed
-- CREATE INDEX idx_jobs_attributes_tags ON jobs((CAST(attributes->'$.tags' AS CHAR(50) ARRAY)));

-- Record this migration
INSERT INTO schema_versions (version, description) 
VALUES ('018', 'Advanced JSON optimization and FTS cleanup Phase 3');
