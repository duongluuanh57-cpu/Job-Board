-- Add FULLTEXT index to jobs table for optimized searching
-- Task 3.2: SQL Optimization

-- We attempt to add it. If it fails because it exists, our migrate.ts will catch and skip it.
ALTER TABLE jobs ADD FULLTEXT idx_jobs_search (title, description, location);

-- Record this migration
INSERT INTO schema_versions (version, description) 
VALUES ('015', 'Add FULLTEXT index to jobs table for optimized searching');
