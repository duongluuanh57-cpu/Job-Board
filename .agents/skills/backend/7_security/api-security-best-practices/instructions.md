# Skill: API Security Best Practices

> **Source:** 03_Backend/02_Engineering/Security.md & Plans

## 🛡️ Defense in Depth

### 1. IP Blocking System
- **Database-backed**: Chặn IP ở mức database, đồng bộ trên toàn bộ Cluster.
- **L1 Cache**: Danh sách IP chặn được cache tại RAM mỗi worker để đảm bảo hiệu năng.

### 2. Rate Limiting Tiers
Giới hạn request theo vai trò người dùng (per worker):
- **Anonymous**: 100 req/min.
- **User**: 500 req/min.
- **Employer**: 1,000 req/min.
- **Admin**: 5,000 req/min.
*Lưu ý: Trong môi trường Cluster, giới hạn thực tế = limit * số lượng workers.*

### 3. Optimized Authentication
- **SHA-256 Hashing**: Dùng cho Refresh Token (giảm tải CPU 95% so với Bcrypt).
- **Token Rotation**: Xoay vòng Refresh Token sau mỗi lần cấp mới Access Token.
- **Graceful Logout**: Thu hồi toàn bộ Refresh Tokens khi đổi mật khẩu/logout.

### 4. Input & Headers Security
- **Zod Validation**: Validate 100% input đầu vào.
- **Helmet**: Cấu hình CSP, HSTS, X-Frame-Options.
- **No Stack Traces**: Không trả về chi tiết lỗi trong production.

## ✅ Verification
- Mọi hành động nhạy cảm phải được ghi log vào `user_activity` (Audit Logging).
- Kiểm tra trạng thái mã hóa dữ liệu nhạy cảm định kỳ.