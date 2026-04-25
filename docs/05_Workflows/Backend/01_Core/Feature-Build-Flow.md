# 🏗️ Feature Build & Test Loop

> **Category:** Core Workflow (Bắt buộc)  
> **Purpose:** Quy trình build và test feature để đảm bảo tính ổn định 100%

---

## 📋 Workflow Overview

Khi triển khai tính năng mới hoặc sửa lỗi, thực hiện theo kịch bản (scenario) sau:

```yaml
feature_build_steps:
  - step: research_patterns
    action: Scan docs/03_Backend/01_Architecture/Architecture.md & Jobs API template.

  - step: database_layer
    on_fail:
      - fix_database (migration/schema)
      - retry

  - step: domain_logic
    on_fail:
      - fix_logic (service/business-rule)
      - retry

  - step: api_interface
    on_fail:
      - fix_api (route/zod-schema/response-envelope)
      - retry

  - step: caching_layer (optional)
    when: Feature is read-heavy or performance-critical
    action: Integrate CacheService (getOrSet/getOrSetX)
    on_fail:
      - fix_caching (keys/ttl/invalidation)
      - retry

  - step: realtime_notifications (optional)
    when: Feature requires real-time updates
    action: Integrate WebSocket notifications
    on_fail:
      - fix_websocket (connection/message-handling)
      - retry

  - step: testing_loop
    actions:
      - run_static_checks:
          - npm run type-check (0 TS errors required)
          - npm run lint (0 Lint errors required)
      - run_tests:
          - npm run test:unit (isolated logic tests)
          - npm run test:integration (full API tests)
          - npm run test:coverage (minimum 80% coverage)
      - if_fail:
          - create_reproduction_test (to isolate bug)
          - analyze_error (trace logs/metrics)
          - check_latency_violation: Compare against budgets in src/config/latency-budgets.ts
          - locate_layer: [database, service, api, cache]
          - apply_fix
          - retry

exit_condition:
  - all_checks_pass == true (0 TS errors, 0 Lint errors)
  - all_tests_pass == true (100% pass rate)
```

---

## 🔄 Detailed Steps

### Step 1: Research Patterns
- Đọc Architecture documentation
- Xem Jobs API template làm reference
- Hiểu rõ patterns hiện tại

### Step 2: Database Layer
- Tạo migration files
- Định nghĩa schema
- Tạo indexes cần thiết
- Test migration up/down

### Step 3: Domain Logic
- Implement service layer
- Business rules validation
- Error handling
- Unit tests cho logic

### Step 4: API Interface
- Tạo routes
- Zod schema validation
- Response envelope format
- Integration tests

### Step 5: Caching Layer (Optional)
- Tích hợp `cacheService.getOrSet` cho các tác vụ READ nặng.
- Thêm logic `cacheService.del` sau khi UPDATE/DELETE thành công.
- Kiểm tra cache hit/miss qua logs hoặc `/health/cache/report`.

### Step 6: Real-time Notifications (Optional)
- Tích hợp `notificationService` và `WebSocketManager`.
- Test gửi nhận thông báo qua demo endpoint.

### Step 7: Performance Profiling (Optional)
- **Khi nào:** Feature có logic phức tạp hoặc tải trọng cao.
- **Action:** Chạy `npm run profile` để kiểm tra CPU bottlenecks.
- **Memory Check:** Kiểm tra heap usage qua Prometheus hoặc capture heap snapshot (SIGUSR2) trong môi trường staging.

### Step 8: Observability & Tracing
- Đảm bảo mọi DB/Cache call truyền `request` context để track latency.
- Sử dụng `tracingService.startSpan` cho các logic phức tạp.
- Kiểm tra Header `X-Trace-Id` và `Server-Timing` trong integration tests.
- **Latency Budget Check**: So sánh kết quả thực tế với định nghĩa trong `src/config/latency-budgets.ts`.

### Step 9: Testing Loop
```bash
# Static checks
npm run type-check  # Must pass with 0 errors
npm run lint        # Must pass with 0 errors

# Tests
npm run test:unit         # Isolated logic tests
npm run test:integration  # Full API tests
npm run test:coverage     # Minimum 80% coverage
```

---

## ✅ Exit Conditions

Feature chỉ được coi là hoàn thành khi:

- ✅ 0 TypeScript errors
- ✅ 0 Lint errors
- ✅ 100% tests passing
- ✅ 80%+ code coverage
- ✅ All integration tests pass
- ✅ Latency budgets met (Checked via Server-Timing)
- ✅ Documentation updated

---

## 🔗 Related Workflows

- [[Testing-Strategy.md]] - Chi tiết về testing
- [[CRUD-Operations.md]] - Standard CRUD patterns
- [[Transaction-Management.md]] - Database transactions

---

*Category: Core | Auto-apply: Yes | Required: Always*
