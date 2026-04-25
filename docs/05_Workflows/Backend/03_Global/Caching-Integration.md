# ⚡ Caching Integration Workflow (Unified CacheService)

> **Category:** Global Workflow (Auto-apply)  
> **Purpose:** Quy trình tích hợp và sử dụng hệ thống Caching hợp nhất (Unified Caching System)
> **Status:** ✅ Complete (Advanced Patterns)
> **Auto-apply:** Yes - Áp dụng cho tất cả các service cần tối ưu hiệu suất

---

## 🏗️ Caching Architecture

Hệ thống sử dụng **CacheService** làm trung tâm, hỗ trợ:
1.  **L1: In-Memory Cache:** Tự động fallback khi Redis không khả dụng (dùng cho Development/Testing).
2.  **L2: Redis Cache:** Hiệu năng cao cho môi trường Production.
3.  **Advanced Protection:** Chống Cache Stampede (Single-Flight) và Thundering Herd (XFetch).

## 🛠️ Implementation Steps

### 1. Sử dụng CacheService trực tiếp (Service Layer)
Luôn ưu tiên sử dụng `cacheService.getOrSet` hoặc `cacheService.getOrSetX` để tận dụng các cơ chế bảo vệ nâng cao.

```typescript
import { cacheService } from '../services/cache.service.js';

// Pattern: Cache-Aside with Stampede Protection
export async function getEntity(id: number) {
  const cacheKey = `entity:${id}`;
  
  return cacheService.getOrSet(cacheKey, async () => {
    // Chỉ thực hiện 1 lần duy nhất ngay cả khi có hàng ngàn request đồng thời
    return await db.fetch(id);
  }, 3600);
}

// Pattern: High-Traffic with XFetch (Probabilistic Early Expiration)
export async function getHotEntity(id: number) {
  return cacheService.getOrSetX(`hot:${id}`, async () => {
    return await db.fetch(id);
  }, 300);
}
```

### 2. Tích hợp Cache Middleware (API Level)
Sử dụng middleware cho các GET request tốn kém tài nguyên.

```typescript
import { cacheMiddleware } from '../middleware/cache.middleware.js';

fastify.get('/heavy-list', {
  preHandler: cacheMiddleware({ 
    ttl: 600,
    keyGenerator: (req) => `custom:key:${req.query.type}`
  })
}, async (request, reply) => {
  // Logic
});
```

### 3. Cache Warming (Proactive Caching)
Sử dụng `CacheWarmingService` để nạp dữ liệu vào cache khi khởi động.

```typescript
// Tích hợp trong src/index.ts
const { cacheWarmingService } = await import('./services/cache-warming.service.js');
cacheWarmingService.startSchedules();
```

## 📋 Naming Conventions

Tuân thủ format: `{domain}:{identifier}:{sub_type}`
- `job:123`
- `user:456`
- `job:slug:frontend-developer`

## ⚠️ Cache Invalidation (Bắt buộc)
Khi dữ liệu thay đổi, phải xóa cache ngay lập tức để tránh dữ liệu rác (stale data).

```typescript
await cacheService.del(`job:${id}`);
await cacheService.delPattern('job:list:*');
```

## ✅ Verification Checklist

- [x] Sử dụng `cacheService` thay vì truy vấn Redis trực tiếp.
- [x] Sử dụng `getOrSet` cho các truy vấn chi tiết thực thể.
- [x] Sử dụng `getOrSetX` cho các endpoint có traffic cực cao.
- [x] X-Cache header trả về `HIT` ở lần gọi thứ 2.
- [x] Dữ liệu Trending đã được pre-load khi khởi động server.
- [x] Cache bị xóa ngay khi thực hiện Update/Delete.

## ⚠️ Troubleshooting
- **Lỗi MySQL `Incorrect arguments`**: Xảy ra khi dùng `LIMIT ?` trong prepared statements. Giải pháp: Dùng `LIMIT ${Number(limit)}`.
- **Lỗi Redis `ECONNREFUSED` dồn dập**: Hệ thống đã có cơ chế tự động giảm tần suất log và dừng thử lại sau 10 lần. Ứng dụng vẫn chạy tốt bằng Memory Cache.

---

*Liên quan:*
- [[Performance-Optimization.md]]

*Last updated: 2026-04-23*
