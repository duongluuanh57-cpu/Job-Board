# Database Schema Documentation

#backend #database #schema #mysql

> **Database:** MySQL 8.0+ with connection pooling and 3NF normalization

---

The database follows **3NF normalization** principles with advanced indexing (Composite, Functional, Prefix) and **Range Partitioning** for high-volume analytics tables. All tables use `utf8mb4` charset for full Unicode support.

---

## Schema Overview

### Core Tables
- `users` - User accounts with authentication
- `blocked_ips` - IP blocking for security
- `schema_versions` - Migration tracking
- `notifications` - System and user notifications

### Job Portal Tables
- `companies` - Company information
- `categories` - Job categories
- `skills` - Technical skills
- `jobs` - Job postings with Full-text search
- `job_skills` - Job-Skills junction
- `job_categories` - Job-Categories junction
- `applications` - Job applications
- `saved_jobs` - User saved jobs

### Analytics Tables (Partitioned)
- `search_history` - User search queries (Partitioned by Year)
- `job_views` - Detailed job view tracking (Partitioned by Year)
- `user_activity` - Audit log of user actions (Partitioned by Year)
- `job_performance` - Aggregated daily job metrics
- `popular_searches` - Trending search terms

---

## Entity Relationship Diagram

```
┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│    users    │    │ companies   │    │ categories  │
│             │    │             │    │             │
│ id (PK)     │◄──┐│ id (PK)     │    │ id (PK)     │
│ email       │   ││ created_by  │    │ parent_id   │◄┐
│ role        │   │└─────────────┘    │ name        │ │
│ ...         │   │                   └─────────────┘ │
└─────────────┘   │                                   │
       ▲          │                                   │
       │          │    ┌─────────────┐               │
       │          │    │    jobs     │               │
┌─────────────┐   │    │             │               │
│notifications│   │    │ id (PK)     │               │
│             │   │    │ company_id  │◄──────────────┘
│ user_id (FK)│◄──┘    │ title       │
│ title       │        │ status      │
└─────────────┘        │ ... (FT Idx)│
                       └─────────────┘
                              │
       ┌──────────────────────┴──────────────────┐
       ▼                                         ▼
┌─────────────┐    ┌─────────────┐        ┌─────────────┐
│ job_views   │    │ job_perf    │        │applications │
│             │    │             │        │             │
│ job_id (FK) │    │ job_id (FK) │        │ job_id (FK) │
│ user_id     │    │ views       │        │ user_id (FK)│
└─────────────┘    └─────────────┘        └─────────────┘
```

---

## Table Definitions (New & Optimized)

### Notifications Table
```sql
CREATE TABLE notifications (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  type ENUM('job_alert', 'application_status', 'message', 'system') DEFAULT 'system',
  title VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  data JSON NULL,
  read_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_notifications_user_id (user_id),
  INDEX idx_notifications_type (type),
  INDEX idx_notifications_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

### Analytics Tables (Partitioned by Year)
```sql
-- Track every job view
CREATE TABLE job_views (
  id BIGINT UNSIGNED NOT NULL,
  job_id BIGINT UNSIGNED NOT NULL,
  user_id BIGINT UNSIGNED NULL,
  ...
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP, -- DATETIME for partitioning
  PRIMARY KEY (id, created_at)
) PARTITION BY RANGE (YEAR(created_at)) (...);

-- Track search history
CREATE TABLE search_history (
  id BIGINT UNSIGNED NOT NULL,
  user_id BIGINT UNSIGNED NULL,
  query VARCHAR(255) NOT NULL,
  ...
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id, created_at)
) PARTITION BY RANGE (YEAR(created_at)) (...);
```

### Optimized Jobs Table (Full-text)
```sql
ALTER TABLE jobs ADD FULLTEXT idx_jobs_search (title, description, location);
```

---

## Migration History

```
├── 013_create_notifications_table.sql   # Added notifications system
├── 014_create_analytics_tables.sql       # Added tracking & audit logs
├── 015_add_fulltext_to_jobs.sql          # Enabled MATCH() AGAINST() search
├── 016_advanced_indexing.sql             # Composite, Functional & Prefix indexes
├── 017_implement_partitioning.sql        # Range Partitioning (Analytics tables)
└── 018_advanced_json_fts.sql             # JSON & Full-Text Search optimization
```

---

## Indexing Strategy

### Performance Indexes
- **Composite:** `idx_jobs_status_published` (status, published_at) for efficient listing.
- **Functional:** `idx_users_email_lower` (LOWER(email)) for case-insensitive login.
- **Prefix:** `idx_search_history_query` (query(50)) to reduce index size.
- **Full-Text:** `idx_jobs_search` on jobs (title, description, location).
- **Optimization Patterns:** 
  - **BatchLoader**: Generic utility for N+1 elimination.
  - **Cursor Pagination**: Standardized via `BaseRepository.paginateByCursor()`.
  - **Conditional Aggregation**: Single-query statistics calculation.

### Scaling Strategy
- **Partitioning:** Analytics tables (`job_views`, `user_activity`, `search_history`) are partitioned by year to handle millions of rows.
- **Read-Write Splitting:** 
  - **Master (Writer):** Handles all `INSERT`, `UPDATE`, `DELETE` operations.
  - **Slaves (Readers):** Handles all `SELECT` operations with random load balancing.
  - **Fallback:** Read operations automatically fallback to Master if Slaves are unavailable.
- **Connection Pooling:** 
  - Optimized pools for both Writer and Reader nodes.
  - **Writer Pool:** 50 connections, 10 idle, 60s timeout.
  - **Reader Pools:** Configurable per replica node with weighted load balancing.

---

## Key Metrics
- **Query Latency**: Target < 50ms for indexed reads, < 100ms for Full-text search.
- **Analytics Aggregation**: Runs nightly (2:00 AM) to populate `job_performance`.
- **Search Efficiency**: FULLTEXT search provides ~5-10x performance boost over `LIKE`.
- **Throughput**: 2000+ concurrent connections supported via optimized pooling.
- **Replication Lag**: Monitored and targeted at < 1s for consistency.
- **SQL Optimization Score**: Automated analyzer with Good/Warning/Critical scoring. ✅

---

## 🔗 Related Workflows

- [[05_Workflows/Backend/02_Optional/Database-Scaling-Workflow.md]] - Replication & RW Splitting details
- [[05_Workflows/Backend/02_Optional/Search-Analytics-Workflow.md]] - FULLTEXT & JSON implementation
- [[05_Workflows/Backend/01_Core/MySQL-Monitoring-Maintenance.md]] - Periodic maintenance tasks
- [[docs/03_Backend/02_Engineering/SQL-Optimization.md]] - Deep dive into SQL optimization patterns

---

*Tags: #backend #database #mysql #schema #analytics #fulltext*  
*Last updated: 24/04/2026*