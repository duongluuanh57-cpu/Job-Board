-- ============================================================================
-- Migration: 017_implement_partitioning_phase2
-- Description: Implement Range Partitioning for analytics tables
-- Author: Antigravity
-- Date: 2026-04-24
-- ============================================================================

-- NOTE: TIMESTAMP is timezone-dependent and cannot be used with YEAR() in partitioning.
-- We convert created_at to DATETIME for partitioning support.

-- 1. Partitioning user_activity table
-- ============================================================================

ALTER TABLE user_activity DROP FOREIGN KEY user_activity_ibfk_1;
ALTER TABLE user_activity MODIFY created_at DATETIME DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE user_activity MODIFY id BIGINT UNSIGNED NOT NULL;
ALTER TABLE user_activity DROP PRIMARY KEY;
ALTER TABLE user_activity ADD PRIMARY KEY (id, created_at);
ALTER TABLE user_activity MODIFY id BIGINT UNSIGNED AUTO_INCREMENT;

ALTER TABLE user_activity PARTITION BY RANGE (YEAR(created_at)) (
    PARTITION p_old VALUES LESS THAN (2024),
    PARTITION p2024 VALUES LESS THAN (2025),
    PARTITION p2025 VALUES LESS THAN (2026),
    PARTITION p2026 VALUES LESS THAN (2027),
    PARTITION p_future VALUES LESS THAN MAXVALUE
);


-- 2. Partitioning search_history table
-- ============================================================================

ALTER TABLE search_history DROP FOREIGN KEY search_history_ibfk_1;
ALTER TABLE search_history DROP FOREIGN KEY search_history_ibfk_2;
ALTER TABLE search_history MODIFY created_at DATETIME DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE search_history MODIFY id BIGINT UNSIGNED NOT NULL;
ALTER TABLE search_history DROP PRIMARY KEY;
ALTER TABLE search_history ADD PRIMARY KEY (id, created_at);
ALTER TABLE search_history MODIFY id BIGINT UNSIGNED AUTO_INCREMENT;

ALTER TABLE search_history PARTITION BY RANGE (YEAR(created_at)) (
    PARTITION p2024 VALUES LESS THAN (2025),
    PARTITION p2025 VALUES LESS THAN (2026),
    PARTITION p2026 VALUES LESS THAN (2027),
    PARTITION p_future VALUES LESS THAN MAXVALUE
);


-- 3. Partitioning job_views table
-- ============================================================================

ALTER TABLE job_views DROP FOREIGN KEY job_views_ibfk_1;
ALTER TABLE job_views DROP FOREIGN KEY job_views_ibfk_2;
ALTER TABLE job_views MODIFY created_at DATETIME DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE job_views MODIFY id BIGINT UNSIGNED NOT NULL;
ALTER TABLE job_views DROP PRIMARY KEY;
ALTER TABLE job_views ADD PRIMARY KEY (id, created_at);
ALTER TABLE job_views MODIFY id BIGINT UNSIGNED AUTO_INCREMENT;

ALTER TABLE job_views PARTITION BY RANGE (YEAR(created_at)) (
    PARTITION p2024 VALUES LESS THAN (2025),
    PARTITION p2025 VALUES LESS THAN (2026),
    PARTITION p2026 VALUES LESS THAN (2027),
    PARTITION p_future VALUES LESS THAN MAXVALUE
);


-- ============================================================================
-- Record this migration
-- ============================================================================
INSERT INTO schema_versions (version, description) 
VALUES ('017', 'Partitioning Strategy Phase 2 - Range partitioning for analytics tables (DATETIME conversion)');
