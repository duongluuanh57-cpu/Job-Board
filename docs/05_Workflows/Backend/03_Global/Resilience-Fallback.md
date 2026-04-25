# 🛡️ Resilience & Fallback Workflow

> **Category:** Global Workflow (Auto-apply)  
> **Purpose:** Đảm bảo hệ thống vẫn hoạt động ổn định (Graceful Degradation) khi các dịch vụ bên ngoài (Redis, DB, v.v.) gặp sự cố.
> **Status:** ✅ Đã triển khai (Integrated in CacheService)

---

## 🏗️ Resilience Principles

Hệ thống tuân thủ nguyên tắc **Fail-Safe**:
1.  **Detection**: Tự động phát hiện dịch vụ ngoại vi gặp sự cố (e.g. `ECONNREFUSED` từ Redis).
2.  **Fallback**: Tự động chuyển hướng sang cơ chế dự phòng (e.g. In-Memory Cache).
3.  **Circuit Breaking**: Ngừng thử lại dồn dập để tránh làm quá tải tài nguyên và làm tràn log.
4.  **Recovery**: Tự động khôi phục khi dịch vụ ngoại vi sẵn sàng trở lại.

## 🛠️ Implementation Examples

### 1. Caching Fallback (Redis -> Memory)
Đây là cơ chế quan trọng nhất vừa được áp dụng. Nếu Redis không khả dụng, `CacheService` sẽ tự động chuyển sang dùng bộ nhớ trong của Node.js.

```typescript
// Tự động xử lý trong src/services/cache.service.ts
async getOrSet<T>(key: string, factory: () => Promise<T>, ttl?: number): Promise<T> {
  try {
    if (this.redisClient.isReady) {
      return await this.redisGetOrSet(key, factory, ttl);
    }
  } catch (error) {
    logger.warn('Redis failed, falling back to In-Memory');
  }
  
  // Fallback to L1 (Memory)
  return await this.memoryCache.getOrSet(key, factory, ttl);
}
```

### 2. Database Resilience
- **Connection Pool**: Sử dụng Pool để tự động quản lý và tái sử dụng các kết nối DB.
- **Retry Logic**: Đối với các thao tác quan trọng, có cơ chế retry với exponential backoff.

## 🚫 Anti-Patterns (Cấm làm)

- **❌ KHÔNG** để lỗi kết nối làm sập toàn bộ ứng dụng (App Crash).
- **❌ KHÔNG** log lỗi kết nối dồn dập (Log Noise). Phải có cơ chế cooldown/throttling.
- **❌ KHÔNG** bắt người dùng chờ đợi vô thời hạn. Phải có timeout cho mọi request ngoại vi.

## ✅ Verification Checklist

- [x] Khi tắt Redis (Docker stop), API vẫn trả về dữ liệu bình thường (X-Cache: HIT từ Memory).
- [x] Logs không bị tràn ngập lỗi `ECONNREFUSED` (đã có Log Cooldown).
- [x] Database Mock hoạt động chuẩn xác khi không có MySQL thật.

---

*Liên quan:*
- [[Caching-Integration.md]]
- [[Error-Handling.md]]
- [[Observability-Monitoring.md]]

*Last updated: 2026-04-23*
