# 💾 Multi-level Caching Guide (L1 + L2)

#backend #redis #memory #caching #performance #optimization

> **Purpose:** Hướng dẫn toàn diện về cơ chế cache đa tầng trong Backend API. Kết hợp tốc độ của bộ nhớ RAM (L1) và khả năng lưu trữ phân tán của Redis (L2).

---

## Architecture Overview

Hệ thống sử dụng mô hình **Tiered Caching** để tối ưu hóa độ trễ:

1.  **Level 1 (L1) - Local Memory**: 
    *   Lưu trữ ngay trong RAM của tiến trình Node.js.
    *   Độ trễ: **< 0.1ms**.
    *   TTL: Cố định ở **60 giây** để đảm bảo dữ liệu không bị "lệch" quá lâu giữa các worker processes.
    *   Phù hợp cho: Các "hot keys" được truy cập hàng nghìn lần mỗi giây.

2.  **Level 2 (L2) - Distributed Redis**:
    *   Lưu trữ trên server Redis tập trung.
    *   Độ trễ: **1ms - 5ms**.
    *   TTL: Tùy chỉnh theo nghiệp vụ (mặc định 1 giờ).
    *   Phù hợp cho: Chia sẻ dữ liệu giữa các workers, lưu trữ lâu dài.

---

## Caching Strategy: The Multi-level Flow

Mọi yêu cầu truy vấn dữ liệu (`get`) sẽ đi theo luồng:
1.  **Check L1**: Nếu có dữ liệu, trả về ngay lập tức.
2.  **Check L2**: Nếu L1 không có nhưng L2 có:
    *   Trả về dữ liệu cho người dùng.
    *   **Populate L1**: Tự động lưu bản sao vào L1 để các request sau nhanh hơn.
3.  **Fetch DB**: Nếu cả 2 lớp đều không có, truy vấn Database và lưu vào cả L2 (TTL dài) và L1 (TTL 60s).

---

## Code Examples

### 1. Unified GetOrSet (Khuyên dùng)
Hàm này tự động xử lý toàn bộ luồng L1 -> L2 -> DB:

```typescript
import { cacheService, CacheKeys } from '../services/cache.service.js';

const job = await cacheService.getOrSet(
  CacheKeys.job(id),
  () => jobRepository.findById(id),
  3600 // Redis TTL: 1 hour (L1 will automatically use 60s)
);
```

### 2. Invalidation (Tính nhất quán)
Khi dữ liệu thay đổi, hàm `del()` sẽ xóa ở cả 2 cấp:

```typescript
// Xóa sạch cả RAM worker hiện tại và Redis
await cacheService.del(CacheKeys.job(id));

// Xóa theo pattern (ví dụ: danh sách công việc)
await cacheService.delPattern('job:list:*');
```

---

## Configuration

Các biến môi trường liên quan:
- `REDIS_ENABLED`: Bật/Tắt lớp L2.
- `REDIS_TTL`: TTL mặc định cho L2.
- `ENABLE_CLUSTERING`: Khi bật đa nhân, mỗi worker sẽ có một bản L1 riêng biệt.

---

## Monitoring & Health

### Health Endpoint
`GET /health/cache` trả về thông tin chi tiết:
- `l1Size`: Số lượng item đang nằm trong RAM.
- `l2Available`: Trạng thái kết nối Redis.

### Performance Targets
- **L1 Hit Rate**: > 40% cho các dữ liệu hot.
- **L2 Hit Rate**: > 70% tổng thể.
- **P95 Latency**: < 5ms.

---

## Best Practices

1.  **Keep L1 Small**: Không lưu các object quá lớn (như blob ảnh) vào L1 để tránh lỗi Out of Memory.
2.  **Short L1 TTL**: Luôn giữ L1 TTL ngắn (mặc định 60s) vì L1 không được chia sẻ giữa các workers.
3.  **Use Singleton Service**: Luôn sử dụng `cacheService` đã export sẵn để đảm bảo tính đồng bộ của locks và memory stores.
4.  **Error Resilience**: Nếu Redis (L2) sập, hệ thống sẽ tự động chuyển sang chế độ "L1 Only" mà không gây gián đoạn dịch vụ.

### ⚠️ Docker Connectivity Tip
Nếu chạy Redis trên Docker Desktop (Windows/Mac) và gặp lỗi `ECONNREFUSED` với `localhost`, hãy đổi `REDIS_HOST` thành `127.0.0.1` trong file `.env` để tránh lỗi phân giải IPv6.

---

*Last updated: 23/04/2026*  
*Version: 1.2.0 (Multi-level Infrastructure)*
