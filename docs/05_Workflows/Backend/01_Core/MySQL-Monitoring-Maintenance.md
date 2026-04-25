# 📊 MySQL Monitoring & Maintenance Workflow

> **Category:** Core Workflow (Bắt buộc cho Production)  
> **Purpose:** Quy trình monitoring, backup/recovery, và security hardening cho MySQL database
> **Status:** ✅ Implemented & Production Ready

---

## 📋 Workflow Overview

Workflow này tập trung vào 3 trụ cột chính:
1. **Performance Monitoring** - Theo dõi hiệu suất database
2. **Backup & Disaster Recovery** - Sao lưu và phục hồi dữ liệu
3. **Security Hardening** - Tăng cường bảo mật database

```yaml
monitoring_maintenance_workflow:
  - task: performance_monitoring
    components:
      - slow_query_analysis
      - table_io_monitoring
      - index_usage_tracking
      - performance_reports
    
  - task: backup_recovery
    components:
      - automated_daily_backups
      - backup_verification
      - restore_procedures
      - retention_policy
    
  - task: security_hardening
    components:
      - security_audit
      - anonymous_user_removal
      - remote_root_disable
      - password_validation

  - task: maintenance_ops
    components:
      - partition_maintenance
      - pool_monitoring_metrics
      - index_audit_and_maintenance (audit-indexes.ts, index-maintenance.job.ts)
      - automated_query_optimization (optimize-queries.ts)
      - cluster_side_effect_management (isFirstWorker pattern)
```

---

## 🔍 Performance Schema Monitoring

### Implementation Files
- `src/services/performance-monitor.service.ts` - Performance monitoring service
- `src/routes/monitoring.ts` - Monitoring API endpoints
- `src/modules/monitoring-service.ts` - Monitoring service module

### Key Features

#### 1. Slow Query Analysis
```typescript
// Tìm các query chậm nhất
GET /api/v1/monitoring/slow-queries?limit=10

// Response includes:
// - digest_text: Query pattern
// - count_star: Execution count
// - avg_sec: Average execution time
// - max_sec: Maximum execution time
// - sum_rows_examined: Total rows scanned
```

#### 2. Table I/O Monitoring
```typescript
// Theo dõi I/O operations trên tables
GET /api/v1/monitoring/table-io?limit=20

// Metrics:
// - count_read: Read operations
// - count_write: Write operations
// - count_fetch: Fetch operations
```

#### 3. Index Usage Tracking
```typescript
// Kiểm tra index nào được sử dụng
GET /api/v1/monitoring/index-usage

// Tìm unused indexes
GET /api/v1/monitoring/unused-indexes

// CLI Tools (Recommended for maintenance)
// - npm run audit:indexes (unused, duplicate, low cardinality)
// - npm run optimize:queries (automated suggestions)
```

#### 4. Performance Reports
```typescript
// Comprehensive performance report
GET /api/v1/monitoring/performance-report

// Includes:
// - Slow queries summary
// - Table I/O statistics
// - Index usage analysis
// - Recommendations
```

---

## 💾 Backup and Disaster Recovery

### Implementation Files
- `src/services/backup.service.ts` - Backup and restore service
- `src/jobs/backup.job.ts` - Automated backup jobs (Worker 1 only)
- `src/routes/backup.ts` - Backup API endpoints

### Key Features

#### 1. Automated Backups
Hệ thống tự động sao lưu dữ liệu mỗi ngày. **Lưu ý:** Chỉ Worker 1 thực thi Job này trong môi trường Cluster.

#### 2. Backup Management
- `GET /api/v1/backup/list` - Danh sách bản sao lưu.
- `POST /api/v1/backup/verify` - Kiểm tra tính toàn vẹn.

#### 3. Restore Procedures
Sử dụng script khôi phục hoặc CLI:
```bash
mysql -u root -p job_board < backup.sql
```

---

## 🚀 Clustering & Multi-worker Operations

Khi chạy hệ thống ở chế độ Cluster (nhiều nhân CPU), việc quản lý các tác vụ mang tính "duy nhất" là cực kỳ quan trọng.

### 1. Guardrail Pattern: Worker 1 Only
Tất cả các side-effects global (Cron jobs, Cache warming, Backup, System logs) phải được bọc trong hàm kiểm tra `isFirstWorker()`.

**Implementation:**
- `src/utils/cluster-helper.ts` - Tiện ích kiểm tra worker ID.
- **Usage:**
```typescript
import { isFirstWorker } from '../utils/cluster-helper.js';

if (isFirstWorker()) {
  // Chỉ Worker 1 thực hiện các việc này
  backupJob.start();
  indexMaintenanceJob.start();
  logger.info('System-wide jobs started');
}
```

---

## 🎯 Success Metrics
- ✅ Slow query detection active
- ✅ Index usage tracking functional
- ✅ Target: P50 < 10ms | P95 < 50ms | P99 < 100ms
- ✅ Partitioning active for large tables

---

*Last Updated: 24/04/2026*  
*Status: ✅ Implemented & Production Ready*
