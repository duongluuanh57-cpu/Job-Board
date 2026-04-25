# Skill: Prometheus & Observability Expert

> **Source:** 06_Plans/Optimization/MySQL Advanced Plan.md

## 📊 Monitoring Strategy

### 1. Key Database Metrics
- **Throughput**: Queries per second (QPS).
- **Latency**: P50, P95, P99 (Target < 100ms).
- **Utilization**: Connection pool (Active vs Idle).
- **Health**: Replication lag, Backup success rate.

### 2. Alerting Thresholds (Critical)
Cấu hình cảnh báo ngay khi chạm các ngưỡng sau:
- **Database Down**: Ngay lập tức.
- **Disk Space**: < 10% còn trống.
- **Connection Pool**: Sử dụng > 90% liên tục trong 5 phút.
- **Replication Lag**: > 60 giây.
- **Slow Queries**: > 100 queries/giờ.

## 🛠️ Diagnostics & Reporting
- **Slow Query Detection**: Phân tích `events_statements_summary_by_digest`.
- **Table I/O Analysis**: Theo dõi `table_io_waits_summary_by_index_usage`.
- **Performance Reports**: Xuất báo cáo định kỳ qua `GET /api/v1/monitoring/performance-report`.

## ✅ Quality Bar
- Mọi action thay đổi database phải có log.
- Dashboard phải hiển thị realtime trạng thái của Pool (Active/Idle/Queue).