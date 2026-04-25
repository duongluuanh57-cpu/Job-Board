# Skill: Caching Patterns (L1 + L2)

> **Source:** 03_Backend/02_Engineering/Caching.md & Plans

## 💾 Multi-level Caching Architecture

### 1. Level 1 (L1) - Local Memory
- **Độ trễ**: **< 0.1ms**.
- **TTL**: Cố định ở **60 giây** để tránh lệch dữ liệu giữa các workers.
- **Sử dụng**: Cho các "hot keys" truy cập hàng nghìn lần/giây. Tránh lưu object quá lớn để ngừa OOM.

### 2. Level 2 (L2) - Distributed Redis
- **Độ trễ**: **1ms - 5ms**.
- **TTL**: Tùy chỉnh theo nghiệp vụ (mặc định 1 giờ).
- **Sử dụng**: Chia sẻ dữ liệu giữa các instances, lưu trữ lâu dài.

## 🔄 Caching Flow (Tiered)
1. **Check L1**: Nếu có, trả về ngay.
2. **Check L2**: Nếu có, trả về và tự động **Populate L1**.
3. **Fetch DB**: Nếu miss cả 2, đọc DB và lưu vào cả L2 (TTL dài) và L1 (TTL 60s).

## 🛠️ Implementation Patterns

### Unified GetOrSet
Luôn sử dụng hàm `getOrSet` để xử lý luồng tự động:
```typescript
const data = await cacheService.getOrSet(
  CacheKeys.item(id),
  () => repository.findById(id),
  3600 // Redis TTL
);
```

### Invalidation
Khi dữ liệu thay đổi, phải xóa ở cả 2 cấp bằng `cacheService.del(key)`.

## ✅ Best Practices
- **Resilience**: Nếu L2 (Redis) sập, hệ thống phải tự động fallback sang **L1 Only**.
- **Monitoring**: Theo dõi `l1Size` và `l2Available` qua endpoint `/health/cache`.
- **Targets**: L1 Hit Rate > 40%, L2 Hit Rate > 70%.

---
*Follow the Tiered Caching Infrastructure for maximum performance.*