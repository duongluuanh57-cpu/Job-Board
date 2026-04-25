# Database Maintenance Guide

#backend #database #mysql #maintenance #backup #security

> **Purpose:** Hướng dẫn các quy trình bảo trì, sao lưu và tối ưu hóa định kỳ cho hệ thống MySQL.

---

## 🛠️ Periodic Maintenance Tasks

Hệ thống yêu cầu các tác vụ bảo trì định kỳ để duy trì hiệu suất:

### 1. Partition Management
Hệ thống tự động quản lý phân vùng cho các bảng lớn (`user_activity`, `search_history`, `job_views`).
- **Job:** `src/jobs/partition-maintenance.job.ts`
- **Tần suất:** Hàng tuần.
- **Hành động:** Tạo phân vùng cho năm tiếp theo và archive dữ liệu > 2 năm.

### 2. Index Defragmentation
Dữ liệu thay đổi nhiều (như `jobs`) có thể làm phân mảnh index.
- **Quy trình:**
  ```sql
  -- Kiểm tra độ phân mảnh
  SELECT TABLE_NAME, DATA_FREE 
  FROM information_schema.TABLES 
  WHERE TABLE_SCHEMA = 'job_portal' AND DATA_FREE > 0;
  
  -- Tối ưu hóa bảng
  OPTIMIZE TABLE jobs;
  ```

### 3. Statistics Update
MySQL Optimizer cần thống kê chính xác để chọn query plan tối ưu.
```sql
ANALYZE TABLE jobs, applications, user_activity;
```

### 4. Index Maintenance & Audit
Hệ thống cung cấp các công cụ tự động để kiểm tra sức khỏe của indexes.
- **Job:** `src/jobs/index-maintenance.job.ts` (Tự động chạy `ANALYZE TABLE` vào Chủ Nhật 2 AM).
- **Script:** `npm run audit:indexes` (Tìm unused, duplicate, và low cardinality indexes).

### 5. Automated Query Optimization
Sử dụng AI-ready script để phân tích Performance Schema và đưa ra gợi ý tối ưu.
- **Command:** `npm run optimize:queries`

### 6. Cluster Side-effect Management
Trong môi trường Clustering, toàn bộ các Jobs bảo trì và sao lưu được cấu hình chỉ chạy trên **Worker 1** để tránh lặp lại công việc và xung đột tài nguyên.
- **Utility**: `src/utils/cluster-helper.ts`
- **Pattern**: `if (isFirstWorker()) { /* run side effect */ }`

---

## 💾 Backup & Recovery Strategy

### 1. Automated Backups
- **Daily Full Backup:** Thực hiện lúc 3:00 AM qua `mysqldump` (Chỉ trên Worker 1).
- **Binlog Archiving:** Cho phép phục hồi đến từng thời điểm (Point-in-time Recovery).

### 2. Manual Backup (API/CLI)
Hệ thống hỗ trợ trigger backup qua Admin API:
- `POST /admin/database/backup`

### 3. Recovery Procedure
```bash
# Phục hồi từ full backup
mysql -u root -p job_portal < backup_2026_04_24.sql

# Phục hồi từ binlog (ví dụ)
mysqlbinlog binlog.000001 | mysql -u root -p
```

---

## 🛡️ Security Audit

Định kỳ kiểm tra quyền truy cập và bảo mật DB:
1. **User Audit:** Đảm bảo không có user thừa hoặc quyền `ALL PRIVILEGES` không cần thiết.
2. **Network Audit:** Đảm bảo DB chỉ chấp nhận kết nối từ Backend API (Whitelisting).
3. **Encryption:** Kiểm tra trạng thái mã hóa dữ liệu nhạy cảm (TDE/App-level).

---

## 📊 Connection Pool Tuning

Khi traffic tăng, cần điều chỉnh tham số pool trong `src/config/database.ts`:
- `connectionLimit`: Max số lượng kết nối thực tế DB chịu được.
- `idleTimeout`: Thời gian đóng kết nối rảnh để tiết kiệm tài nguyên.
- `maxIdle`: Số lượng kết nối luôn giữ mở để tránh overhead khi mở mới.

---

## 🔗 Related Documentation
- [[docs/03_Backend/02_Engineering/SQL-Optimization.md]] - Tối ưu hóa truy vấn chuyên sâu
- [[05_Workflows/Backend/01_Core/MySQL-Monitoring-Maintenance.md]] - Workflow bảo trì thực tế

---

*Last updated: 24/04/2026*  
*Status: Production Ready ✅*
