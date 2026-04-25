# 💾 Multi-level Caching Workflow (L1 + L2)

> **Category:** Optional Workflow (Theo feature)  
> **Purpose:** Tối ưu hiệu năng bằng cơ chế cache 2 lớp (L1 Memory + L2 Redis)  
> **When to use:** Khi feature cần truy cập dữ liệu cực nhanh (<1ms) và giảm tải cho Redis/DB

---

## 📋 Workflow Steps

```yaml
caching_integration_steps:
  - step: identify_caching_needs
    examples:
      - Extremely hot data (Job detail, Popular searches)
      - Session-scoped data
      - Platform-wide configurations
      - Database query results (Read-heavy)

  - step: implement_multi_level_strategy
    levels:
      L1_Memory:
        engine: Node.js In-memory (Map-based LRU)
        ttl: Fixed at 60 seconds (Ensure eventual consistency)
        latency: <0.1ms
      L2_Redis:
        engine: Redis Server
        ttl: Configurable (default 3600s)
        latency: 1ms - 5ms

  - step: use_unified_cache_service
    pattern: Check L1 → If miss, check L2 → If hit L2, populate L1 → If miss L2, fetch from DB
    code: |
      // Pattern: Multi-level GetOrSet
      const data = await cacheService.getOrSet(
        CacheKeys.job(id),
        () => jobRepository.findById(id),
        3600 // Redis TTL: 1 hour
      );

  - step: write_strategies
    actions:
      set: Update both L1 and L2 simultaneously
      delete: Invalidate both L1 and L2 to prevent stale data
      pattern_delete: Clear L1 matches and L2 pattern matches
```

---

## ⚙️ Configuration & Resilience

```yaml
multi_level_configuration:
  L1_settings:
    max_size: 2000 items
    eviction: LRU (Least Recently Used)
    ttl_override: 60s (fixed for safety)
  
  resilience:
    - if_redis_down: 
        action: Seamlessly continue using L1 only
        impact: Higher DB load, but app stays alive
    - cache_stampede:
        protection: Single-Flight locks used in getOrSet()
```

---

## 📊 Monitoring & Performance

```yaml
health_checks:
  - GET /health/cache: Shows both L1 size and L2 connectivity
  - GET /health/full: Comprehensive health of all cache layers

performance_targets:
  - L1_Hit_Rate: Target > 40% (For very hot keys)
  - L2_Hit_Rate: Target > 70%
  - Overall_Latency: Target < 5ms (P95)
```

---

## 💡 Best Practices

- **Short L1 TTL**: Giữ L1 TTL ngắn (60s) để tránh việc dữ liệu bị out-of-sync quá lâu giữa các cluster nodes.
- **Consistent Invalidation**: Luôn dùng `cacheService.del()` để xóa trắng cả 2 lớp khi có update.
- **Avoid L1 Overuse**: Không nên cache các Object quá lớn vào L1 để tránh gây Memory Leak/GC overhead.
- **Cluster Awareness**: Hiểu rằng L1 là local của từng worker, L2 là shared giữa các workers.

---

## ✅ Testing Checklist

- [ ] L1 Hit: Verify latency is < 1ms
- [ ] L1 Miss -> L2 Hit: Verify L1 is populated after the first request
- [ ] L1/L2 Miss -> DB: Verify data is stored in both levels
- [ ] Update Entity: Verify both L1 and L2 are invalidated/updated
- [ ] Redis Down: Verify app continues to work using L1
- [ ] TTL: Verify Redis TTL is respected independently of L1 60s window
- [ ] Health Check: Verify `l1Size` and `l2Available` are reported correctly

---

## 📚 Related Documentation

- **[[03_Backend/02_Engineering/Caching|Advanced Caching Guide]]**
- **[[Latency-Optimization-Workflow]]** - Performance optimization details

---

*Category: Optional | Status: Complete | Last Updated: 24/04/2026*
