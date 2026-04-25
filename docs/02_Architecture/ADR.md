# 📝 Architecture Decision Records (ADR)

#architecture #decisions #adr #history

> [!NOTE] 
> Tài liệu này ghi lại các quyết định quan trọng về công nghệ và kiến trúc trong dự án, giúp hiểu rõ lý do (The "Why") đằng sau sự lựa chọn.

---

## 1. Sử dụng Fastify thay vì Express
- **Ngày**: 2026-01-10
- **Trạng thái**: ✅ Đã thực thi
- **Lý do**: Hiệu năng cao, hệ thống Plugin mạnh mẽ, hỗ trợ JSON Schema validation mặc định cực nhanh.

---

## 2. Sử dụng Vitest thay vì Jest
- **Ngày**: 2026-01-15
- **Trạng thái**: ✅ Đã thực thi
- **Lý do**: Tốc độ cực nhanh, hỗ trợ TypeScript native, tương thích tốt với các thư viện hiện đại.

---

## 3. Sử dụng MySQL làm Database chính
- **Ngày**: 2026-01-12
- **Trạng thái**: ✅ Đã thực thi
- **Lý do**: Độ ổn định cao, phổ biến, hỗ trợ tốt các tính năng quan hệ và ACID.

---

## 4. Kiến trúc Repository - Service - Route
- **Ngày**: 2026-01-20
- **Trạng thái**: ✅ Đã thực thi
- **Lý do**: Tách biệt layer giúp code dễ test, bảo trì và tránh tình trạng "Fat Controller".

---

## 5. Sử dụng Redis làm Cache Layer
- **Ngày**: 2026-03-15
- **Trạng thái**: ✅ Đã thực thi
- **Lý do**: Tăng tốc độ phản hồi cho dữ liệu nóng, giảm tải cho MySQL.

---

## 6. Real-time Notifications với WebSocket
- **Ngày**: 2026-04-01
- **Trạng thái**: ✅ Đã thực thi
- **Lý do**: Thông báo tức thời cho người dùng, tiết kiệm tài nguyên hơn HTTP Polling.

---

## 7. Kiến trúc Modular Monolith hướng Microservices
- **Ngày**: 2026-04-15
- **Trạng thái**: ✅ Đã thực thi
- **Lý do**: Chia nhỏ module theo Domain giúp dễ quản lý và sẵn sàng tách service trong tương lai.

---

## 8. Advanced Caching Patterns & Resilience
- **Ngày**: 2026-04-23
- **Trạng thái**: ✅ Đã thực thi
- **Lý do**: Giải quyết Cache Stampede bằng Single-Flight và XFetch, đảm bảo 100% uptime với Smart Fallback.

---

## 9. Node.js Clustering (Multi-core Scaling)
- **Ngày**: 2026-04-23
- **Trạng thái**: ✅ Đã thực thi
- **Bối cảnh**: Hệ thống Node.js đơn luồng không tận dụng được tài nguyên của các server đa nhân hiện đại.
- **Quyết định**: Sử dụng module `node:cluster` để chạy một worker trên mỗi nhân CPU.
- **Lý do**:
    - Tăng gấp 2-4 lần khả năng xử lý request đồng thời (Throughput).
    - Tự động hồi sinh (Revive) các worker bị crash, tăng tính ổn định.
    - Phân tách tác vụ: Worker 1 chịu trách nhiệm Cron/Cache Warming, các worker khác xử lý API.
- **Hệ quả**: Cần quản lý state giữa các worker thông qua Redis (như WebSockets).

---

## 10. Multi-level Caching Architecture (L1 + L2)
- **Ngày**: 2026-04-23
- **Trạng thái**: ✅ Đã thực thi
- **Bối cảnh**: Truy cập Redis (L2) vẫn tốn chi phí mạng (~1-5ms), gây nghẽn khi lượng truy cập cực cao.
- **Quyết định**: Kết hợp **In-Memory Cache (L1)** và **Redis Cache (L2)**.
- **Lý do**:
    - L1 cung cấp dữ liệu ngay lập tức (<0.1ms).
    - L2 đảm bảo tính nhất quán giữa các worker node.
    - Giảm 70-80% traffic đến Redis server.
- **Hệ quả**: Cần chiến lược Invalidation đồng bộ trên cả 2 lớp.

---

## 11. MySQL 8.0 FULLTEXT Indexing
- **Ngày**: 2026-04-23
- **Trạng thái**: ✅ Đã thực thi
- **Bối cảnh**: Tìm kiếm bằng `LIKE %query%` quá chậm khi dữ liệu Jobs lên hàng triệu dòng.
- **Quyết định**: Triển khai FULLTEXT INDEX trên các cột quan trọng.
- **Lý do**:
    - Tốc độ tìm kiếm nhanh gấp 10-20 lần so với `LIKE`.
    - Hỗ trợ tính điểm độ liên quan (Relevance score).
    - Không cần cài đặt ElasticSearch cho các nhu cầu tìm kiếm tầm trung.
- **Hệ quả**: Yêu cầu cấu hình index đúng trong migration.

---

*Last updated: 23/04/2026*
