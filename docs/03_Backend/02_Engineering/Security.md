# Security Guide

#backend #security #authentication #authorization #owasp

> **Purpose:** Tài liệu hướng dẫn triển khai bảo mật toàn diện, bao gồm Authentication, Authorization và các cơ chế phòng chống tấn công cho Backend API.

---

## 🔐 Security Layers

Hệ thống bảo mật được xây dựng theo mô hình nhiều lớp (Defense in Depth):

### 1. IP Blocking (Database-backed)
Cơ chế chặn IP ở mức cơ sở dữ liệu, cho phép Admin khóa vĩnh viễn hoặc tạm thời các IP có dấu hiệu tấn công.
- **Consistency**: Được đồng bộ hóa trên toàn bộ Cluster nhờ database dùng chung.

### 2. Rate Limiting (Cluster-aware considerations)
Sử dụng `@fastify/rate-limit` để giới hạn số lượng request.
- **Current State**: Đang hoạt động ở mức **Local-per-worker**. Trong môi trường Cluster, giới hạn thực tế = `limit * số lượng workers`.
- **Recommendation**: Đối với môi trường scale lớn, nên cấu hình Redis store cho Rate Limit để đồng bộ hóa giới hạn trên toàn hệ thống.

### 3. JWT Authentication (Optimized)
- **Update**: Sử dụng **SHA-256** để hash Refresh Token thay vì Bcrypt, giảm tải CPU 95% trên luồng Auth.
- **Rotation**: Refresh Token được xoay vòng sau mỗi lần cấp mới Access Token để ngăn chặn tấn công Replay.

---

## 🔑 Authentication Flow

```mermaid
sequenceDiagram
    participant C as Client
    participant S as Server (Worker)
    participant D as Database/Redis

    C->>S: POST /login {email, pass}
    S->>D: Verify & Find User
    S->>S: Generate JWT & Refresh Token
    S->>D: Store Hashed Refresh Token
    S-->>C: Return Tokens
```

---

## 🛡️ Authorization (RBAC)

Hệ thống sử dụng Role-Based Access Control với các vai trò:
- `user`: Ứng viên (mặc định).
- `employer`: Nhà tuyển dụng (có quyền quản lý Jobs).
- `admin/subadmin`: Quản trị viên hệ thống.

---

## 🚫 IP Blocking System

### Cơ chế hoạt động:
1. **Middleware**: Kiểm tra IP của request với danh sách trong database.
2. **Cache**: Danh sách IP bị chặn được cache trong RAM của mỗi worker (L1) và tự động làm mới để đảm bảo hiệu năng.

---

## ⚡ Rate Limit Tiers

| User Type | Requests/Minute (per worker) |
|:---|:---|
| **Anonymous** | 100 |
| **User** | 500 |
| **Employer** | 1,000 |
| **Admin** | 5,000 |

---

## 🏗️ Database Security

Hệ thống bảo vệ dữ liệu ở mức database thông qua:
1. **Weighted Privileges**: Backend service chỉ sử dụng các user có quyền tối thiểu cần thiết (DML: SELECT/INSERT/UPDATE/DELETE).
2. **Read-Only Nodes**: Phân tách luồng đọc sang Slave nodes với quyền `ReadOnly` ở mức database engine.
3. **Audit Logging**: Mọi hành động thay đổi dữ liệu nhạy cảm đều được ghi lại trong bảng `user_activity`.
4. **Connection Pool Isolation**: Giới hạn kết nối tối đa để ngăn chặn tấn công DoS qua tài nguyên database.

---

*Last updated: 23/04/2026*  
*Version: 1.4.0 (Hardened & Cluster-aware)*
