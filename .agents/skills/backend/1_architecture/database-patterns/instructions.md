# Skill: Database Design & Maintenance Patterns

> **Source:** 06_Plans/Optimization/MySQL Advanced Plan.md (970 lines version)

## 🏛️ Advanced Architecture

### 1. Read-Write Splitting (Master-Slave)
- **Writer (Primary)**: Thao tác DML (`INSERT/UPDATE/DELETE`).
- **Reader (Replicas)**: Thao tác `SELECT` ngẫu nhiên giữa các replicas. Fallback về Master nếu Slave sập.

### 2. High-Performance Indexing
- **Covering Index**: Tối ưu query không cần truy cập table.
- **Defragmentation**: `OPTIMIZE TABLE` hàng tháng cho các bảng `jobs`, `applications` ( fragmentation > 30%).
- **Statistics**: `ANALYZE TABLE` để tối ưu Query Planner.

## 🛠️ Maintenance & Operations

### Partition Management
- **Tables**: `user_activity`, `search_history`, `job_views`.
- **Action**: Chạy `partition-maintenance.job.ts` để tạo phân vùng mới cho năm tiếp theo (p2027, p2028).

### Daily/Weekly Checks
- **Daily**: Check slow queries (`GET /api/v1/monitoring/slow-queries`) và backup status.
- **Weekly**: Review unused indexes và verify backup integrity.

## 🚨 Troubleshooting
- **Slow Queries**: Kiểm tra `sum_rows_examined` và thêm index còn thiếu.
- **Pool Exhaustion**: Tăng `connectionLimit` (mặc định 50) nếu `queuedRequests` tăng cao.
- **Replication Lag**: Kiểm tra `SHOW SLAVE STATUS` và độ trễ giây.

## 🛡️ Database Hardening
- Loại bỏ anonymous users: `DELETE FROM mysql.user WHERE user = '';`
- Chặn root remote: `UPDATE mysql.user SET host = 'localhost' WHERE user = 'root';`
- Enforce Password Policy: Length 12, Mixed Case, Special Char.

---
*Target: P50 < 10ms | P95 < 50ms | P99 < 100ms.*