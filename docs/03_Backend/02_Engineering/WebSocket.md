# WebSocket Real-Time Notifications Guide

#backend #websocket #realtime #notifications #api

> **Purpose:** Hướng dẫn triển khai và sử dụng WebSocket cho thông báo thời gian thực.

---

## 🏗️ Architecture (Phase 4 Ready)

Hệ thống WebSocket được tích hợp chặt chẽ với dịch vụ Thông báo (`NotificationService`):

### 1. Connection Management
- Mỗi kết nối được xác thực qua JWT token ở query parameter.
- Hỗ trợ một người dùng kết nối từ nhiều thiết bị (Map of Sets).
- Cơ chế **Heartbeat (30s)** để dọn dẹp các kết nối "chết".

### 2. Clustering & Scalability (Important Note) ⚠️
Khi chạy hệ thống ở chế độ **Clustering** (đa nhân):
- **Current Limitation**: Các kết nối WebSocket được lưu trữ cục bộ trong bộ nhớ của mỗi Worker.
- **Inter-worker Communication**: Nếu một sự kiện (ví dụ: Job Alert) xảy ra ở Worker A nhưng Client lại kết nối ở Worker B, thông báo sẽ không được gửi realtime ngay lập tức (nhưng vẫn được lưu vào DB).
- **Roadmap**: Cần triển khai **Redis Pub/Sub** để broadcast sự kiện giữa các workers, đảm bảo thông báo realtime hoạt động chính xác 100% trong môi trường phân tán.

---

## 🔌 WebSocket Endpoint

```
ws://localhost:4000/ws?token=YOUR_JWT_TOKEN
```

---

## 💬 Message Schema

Hệ thống sử dụng format JSON cho mọi thông điệp:

| Type | Direction | Purpose |
|:---|:---|:---|
| `ping` / `pong` | Both | Duy trì kết nối |
| `notification` | Server -> Client | Gửi nội dung thông báo mới |
| `notification_read` | Server -> Client | Cập nhật trạng thái đã đọc |
| `system` | Server -> Client | Thông báo từ hệ thống |

---

## 🧪 Testing & Demo

Bạn có thể sử dụng các endpoint demo để kiểm tra:
- `POST /api/v1/demo/send-notification`: Gửi thông báo test cho chính mình.
- `GET /api/v1/demo/websocket-stats`: Xem số lượng kết nối hiện tại trên worker đó.

---

*Last updated: 23/04/2026*  
*Version: 1.1.0 (Cluster-aware considerations)*
