# Skill: SQL Optimization

> **Source:** SQL Optimization Plan

## 🛠️ Optimization Loop

### 1. Identify Slow Queries
- Sử dụng `EXPLAIN ANALYZE` để hiểu cách MySQL thực thi câu lệnh.
- Theo dõi log `Slow Queries` (>200ms).

### 2. Query Refactoring
- **Subqueries vs Joins**: Ưu tiên `JOIN` thay vì `Dependent Subqueries`.
- **Exist vs In**: Sử dụng `EXISTS` cho các bảng lớn khi kiểm tra sự tồn tại.
- **Limit Offset**: Tránh `OFFSET` lớn; hãy sử dụng **Cursor-based Pagination** (Keyset pagination).

### 3. Connection Management
- Luôn sử dụng Pool và giải phóng connection ngay sau khi dùng.
- Cấu hình `idleTimeout` và `maxIdle` để cân bằng giữa RAM và độ trễ khởi tạo.

## ✅ Verification
- Mọi câu query mới phải chạy dưới 50ms với dữ liệu mẫu (10k rows).
- Kiểm tra `Server-Timing` header để xác nhận `db` duration.