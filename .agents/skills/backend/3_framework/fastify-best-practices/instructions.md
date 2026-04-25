# Skill: Fastify Best Practices

> **Source:** 03_Backend/02_Engineering/ & Framework Principles

## ⚡ Framework Principles

### 1. Plugin System & Encapsulation
- Sử dụng `fastify-plugin` (fp) cho các plugin cần chia sẻ (Auth, DB, Cache).
- Tổ chức code theo mô hình: `plugins/`, `routes/`, `hooks/`, `schemas/`.

### 2. Validation & Serialization
- **AJV Validation**: 100% route phải có schema định nghĩa input.
- **Serialization**: Luôn định nghĩa `response` schema để lọc dữ liệu thừa và tăng tốc độ JSON stringify (nhanh gấp 2-5 lần).

### 3. Lifecycle Hooks
- `onRequest`: Check Auth, Rate Limit.
- `preHandler`: Business validation.
- `onSend`: Thêm headers bảo mật, log metrics.

## 🔌 WebSocket Integration
- **Auth**: Xác thực qua JWT token trong query parameter (`?token=...`).
- **Heartbeat**: Cơ chế Ping/Pong mỗi 30s để giữ kết nối.
- **Multi-device Support**: Hỗ trợ một người dùng kết nối từ nhiều thiết bị.
- **Cluster Note**: Lưu ý đồng bộ sự kiện giữa các workers qua Redis Pub/Sub (Roadmap).

## 🚫 Anti-Patterns
- Viết business logic trực tiếp trong handler; hãy dùng `services`.
- Sử dụng `console.log` thay vì logger tích hợp (`app.log`).
- Bỏ qua việc định nghĩa response schema.

---
*Fastify Excellence: Built for Speed and Security.*