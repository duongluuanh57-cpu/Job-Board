# 📡 WebSocket Real-Time Notifications Workflow

> **Category:** Optional Workflow (Theo feature)  
> **Purpose:** Real-time notifications trong môi trường Clustering.
> **When to use:** Khi cần gửi thông báo tức thời (Job Alert, Application Update).

---

## 🏗️ Workflow trong môi trường Đa nhân (Cluster)

Khi hệ thống chạy trên nhiều CPU cores, bạn cần lưu ý quy trình sau:

### 1. Connection Lifecycle
- **Step 1**: Client kết nối và gắn vào **một worker cụ thể** (ví dụ Worker 3).
- **Step 2**: Worker 3 lưu trữ socket này trong `wsManager` (Local memory).
- **Step 3**: Để duy trì kết nối, Client PHẢI gửi `ping` mỗi 30s.

### 2. Notification Delivery (Current Status) ⚠️
Hiện tại, thông báo chỉ được gửi Real-time nếu **User và Trigger cùng nằm trên một Worker**.
- **Nếu User online**: `NotificationService` kiểm tra `wsManager` địa phương.
- **Nếu User offline/Khác worker**: Thông báo được lưu vào DB. User sẽ nhận được khi reload trang hoặc polling.

### 3. Future Scalability (Redis Pub/Sub)
Để hỗ trợ gửi realtime xuyên worker:
- Cần publish sự kiện lên Redis Channel.
- Mọi workers đều subscribe channel này.
- Worker nào đang giữ socket của User sẽ thực hiện gửi tin nhắn.

---

## 📋 Integration Steps

```typescript
import { notificationService } from '../services/notification.service';

// 1. Tạo thông báo (Tự động handle DB + Local WS)
const notification = await notificationService.create({
  user_id: 123,
  type: 'job_alert',
  title: 'Tiêu đề',
  message: 'Nội dung thông báo'
});

// 2. Kiểm tra log
// "Real-time notification sent..." -> User online trên cùng worker
// "User not connected..." -> User offline hoặc ở worker khác
```

---

## ✅ Checklist cho Developer
- [x] Đã xử lý trường hợp User offline (Lưu DB).
- [x] Đã sử dụng `wsManager` để quản lý danh sách kết nối.
- [x] Đã cấu hình heartbeat 30s phía Client.
- [x] (Quan trọng) Đã thông báo cho phía Frontend về cơ chế "Eventual Real-time" trong môi trường Cluster.

---

*Last updated: 24/04/2026*  
*Status: Complete (Clustering aware)*
