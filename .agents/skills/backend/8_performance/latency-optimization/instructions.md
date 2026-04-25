# Skill: Latency Optimization

> **Source:** 03_Backend/Performance & Final Reports

## ⚡ High-Performance Patterns

### 1. Tiered Latency Targets
- **L1 Cache (RAM)**: < 0.1ms.
- **L2 Cache (Redis)**: < 5ms.
- **Database (Indexed)**: < 20ms.
- **Auth Timing**: < 10ms.
- **Total Hot Path**: < 1ms (cho dữ liệu đã cache).

### 2. Implementation Loop
- **Profiling**: Sử dụng `npm run profile` (CPU) và `kill -USR2` (Memory Snapshots) để tìm nút thắt cổ chai.
- **Server-Timing**: Sử dụng header để monitor `db`, `cache`, và `total` duration trên từng request.
- **Clustering**: Tận dụng tối đa đa nhân CPU để song song hóa việc xử lý.

### 3. Search & Data Scaling
- **FULLTEXT Search**: Thay thế `LIKE` để giảm tải DB và giảm latency tìm kiếm (>90%).
- **Partition Pruning**: Thiết kế query tận dụng phân vùng để tránh scan dữ liệu thừa.

## ✅ Quality Standards
- **P95 Latency**: Luôn duy trì dưới 200ms cho các tác vụ phức tạp.
- **Throughput**: Phải chịu tải được 3500+ RPS (đã xác thực qua K6).
- **Graceful Degradation**: Hệ thống vẫn hoạt động khi Redis sập (fallback về L1/DB).

---
*Target: Diamond Standard Production-Ready Backend.*