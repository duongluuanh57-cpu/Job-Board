# Monitoring & Performance Testing Guide

#backend #monitoring #prometheus #k6 #performance #observability

> **Purpose:** Tài liệu hướng dẫn giám sát hiệu năng thời gian thực và quy trình kiểm thử áp lực (Stress Testing) cho hệ thống.

---

## 📈 Real-time Monitoring Architecture

Hệ thống sử dụng Prometheus & Grafana để giám sát các chỉ số sau:

### 1. Cluster Monitoring
Khi bật Clustering, hệ thống sẽ giám sát từng worker riêng biệt:
- `worker_id`: ID của tiến trình worker.
- `process_cpu_seconds_total`: CPU usage trên mỗi worker.
- `process_resident_memory_bytes`: RAM usage trên mỗi worker.
- **Log Management**: Hệ thống sử dụng cơ chế lọc log thông minh (`isFirstWorker`), chỉ cho phép các worker đầu tiên ghi nhận các log mang tính "hệ thống" (Registration, Job status) để tránh spam output khi chạy nhiều nhân.

### 2. Tiered Cache Monitoring
Giám sát hiệu quả của bộ nhớ đệm 2 lớp:
- `cache_hits_total{level="L1|L2"}`: Tỷ lệ trúng cache theo từng lớp.
- `l1_cache_size`: Số lượng items hiện có trong RAM của worker.
- `cache_operation_duration_ms`: Độ trễ của các thao tác Cache (P95 < 5ms).

### 3. Database Performance
Hệ thống giám sát chuyên sâu MySQL metrics:
- `db_query_duration_seconds`: Histogram thời gian thực hiện query (P50, P95, P99).
- `db_connections_active`: Số lượng kết nối đang sử dụng (Writer vs Reader).
- `db_pool_utilization`: % pool đang bị chiếm dụng.
- `db_replication_lag_seconds`: Độ trễ dữ liệu giữa Master và Slave.
- `db_slow_queries_total`: Số lượng truy vấn vượt quá threshold (1s).
- `db_queries_total`: Tổng số truy vấn thực hiện.
- `db_buffer_pool_hit_rate`: Hiệu quả sử dụng RAM của InnoDB.

---

## 🧪 Stress Testing

Để đảm bảo hệ thống chịu được tải cao, chúng ta sử dụng **K6**.

### 1. Kịch bản Test (`tests/stress/load-test.js`)
Kịch bản mô phỏng 1000 người dùng truy cập đồng thời, thực hiện các thao tác:
- Xem danh sách Jobs (CDN/L1 Cache).
- Tìm kiếm Jobs (Full-text Search).
- Đăng nhập/Xem Profile (L1+L2 Cache).

### 2. Thực thi Test
```bash
# Cài đặt: brew install k6
k6 run tests/stress/load-test.js
```

### 3. Performance Thresholds (Ngưỡng đạt)
Hệ thống phải vượt qua các chỉ số sau:
- `http_req_duration`: **p(95) < 200ms**.
- `http_req_failed`: **< 1%**.
- `iterations`: Phải duy trì ổn định không bị tụt dốc (Graceful degradation).

---

## 🛠️ Advanced Diagnostics

### 1. Server-Timing Headers
Mọi response đều đi kèm header `Server-Timing`, cho phép Developer debug hiệu năng trực tiếp trên Browser:
- `db`: Thời gian query SQL.
- `cache`: Thời gian L1/L2 access.
- `total`: Tổng thời gian xử lý.

### 2. Profiling (Review)
- **CPU Profile**: `npm run profile`
- **Memory Snapshot**: `kill -USR2 <pid>`
- **Automated SQL Optimization**: `npm run optimize:queries` (Phân tích Performance Schema)

---

## ✅ Monitoring Checklist
- [ ] Dashboard Grafana hiển thị biểu đồ cho từng Cluster Worker.
- [ ] Cảnh báo (Alerts) đã được thiết lập cho `LatencyBudgetViolation`.
- [ ] Đã chạy K6 Stress Test thành công sau mỗi lần thay đổi kiến trúc DB/Cache.
- [ ] Endpoint `/health/full` và `/metrics` hoạt động ổn định.

---

## 🔗 Related Workflows

- [[05_Workflows/Backend/01_Core/MySQL-Monitoring-Maintenance.md]] - Database monitoring & maintenance tasks
- [[05_Workflows/Backend/03_Global/Observability-Monitoring.md]] - General observability patterns

---

*Last updated: 24/04/2026*  
*Version: 1.4.0 (Cluster & Side-effect Management Ready)*
