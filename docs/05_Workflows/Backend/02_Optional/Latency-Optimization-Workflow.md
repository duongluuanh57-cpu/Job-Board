# ⚡ Latency Optimization Workflow

#backend #performance #latency #optimization #workflow

> **Category:** Optional Workflow (Khuyến nghị cho production)  
> **Purpose:** Quy trình đo lường, phân tích và tối ưu hóa hiệu năng hệ thống ở mức hạ tầng và code.

---

## 📋 Performance Monitoring & Infrastructure

### 1. Multi-core Clustering
Hệ thống tận dụng tối đa CPU cores thông qua Node.js Cluster.
- **Auto-scaling**: Tự động tạo workers dựa trên số nhân CPU (hoặc `WEB_CONCURRENCY`).
- **Resilience**: Tự động hồi sinh (revive) worker nếu bị crash.
- **Worker Awareness**: Các tác vụ chạy nền (Cron, Cache Warming) chỉ chạy trên **Worker 1**.

### 2. Multi-level Caching Strategy
Tối ưu hóa độ trễ truy cập dữ liệu bằng cách kết hợp bộ nhớ RAM và Redis.
- **L1 (Memory)**: <0.1ms, lưu các hot-keys trong 60 giây.
- **L2 (Redis)**: 1-5ms, lưu trữ tập trung và dài hạn.
- **Flow**: Request → Check L1 → Check L2 → Populate L1 → Return.

### 3. CDN & Edge Optimization
Sử dụng chuẩn `Cache-Control` để tối ưu hóa việc phân phối qua CDN (Cloudflare).
- **Public Routes**: (e.g., Job listings) dùng `public, s-maxage=600`.
- **Private Routes**: Dùng `private` để bảo mật dữ liệu người dùng.

---

## 🧪 Performance Testing (Hardening)

Để đảm bảo các thay đổi không làm giảm hiệu năng, chúng ta sử dụng **K6 Stress Testing**:

### Chạy Stress Test
```bash
# Cài đặt K6 (nếu chưa có)
# brew install k6 hoặc tải từ k6.io

# Thực thi test
k6 run tests/stress/load-test.js
```

### Chỉ số đánh giá (Thresholds)
- **P95 Latency**: < 200ms
- **Error Rate**: < 1%
- **Throughput**: Phải tăng tỉ lệ thuận với số lượng nhân CPU (Linear scaling).

---

## 🔄 Optimization Loop

Khi phát hiện một endpoint có P95 > 200ms:

1. **Phân tích Header**:
   - Kiểm tra `Server-Timing` trong trình duyệt.
   - Nếu `cache` hit là `L2`, cân nhắc tăng TTL cho `L1`.
   - Nếu `db` cao: Chuyển sang [[SQL-Optimization-Workflow]].

2. **Kiểm tra Cluster Load**:
   - Xem logs để đảm bảo requests được phân phối đều giữa các workers.
   - Kiểm tra xem có hiện tượng nghẽn Event Loop không.

3. **Verify**:
   - Chạy `k6 run tests/stress/load-test.js` để kiểm chứng sau khi sửa.

---

## 📊 Latency Budgets (SLA)

| Loại Endpoint | Target P95 | Caching Strategy |
|:---|:---|:---|
| **Public Read** (Jobs) | **< 30ms** | L1 + L2 + CDN |
| **User Profile** | **< 80ms** | L1 + L2 |
| **Write Operations** | **< 300ms** | Invalidation L1/L2 |
| **Search** | **< 150ms** | FULLTEXT + L1 |

---

## ✅ Checklist cho PR
- [ ] Đã kiểm tra hiệu năng với ít nhất 2 CPU workers (`ENABLE_CLUSTERING=true`).
- [ ] Header `Server-Timing` hiển thị chính xác các thành phần.
- [ ] Đã chạy K6 test cục bộ và đạt Thresholds.
- [ ] Dữ liệu quan trọng đã được cấu hình Multi-level Cache.

---

*Category: Performance | Status: Complete | Last Updated: 24/04/2026*
