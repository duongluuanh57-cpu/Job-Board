# 🧪 Testing Strategy

> **Category:** Core Workflow (Bắt buộc)  
> **Purpose:** Chiến lược testing toàn diện cho mọi feature

---

## 📋 Testing Pyramid

```
         /\
        /  \      Stress Tests
       /____\     - High traffic simulation (K6)
      /      \    
     /________\   Integration Tests (25%)
    /          \  - API endpoints / DB
   /____________\ Unit Tests (70%)
  /              \
 /________________\ - Logic / Validators
```

---

## 🎯 Testing Requirements

### 1. Functional Testing (Unit & Integration)
- **Unit Tests**: Kiểm tra logic nghiệp vụ cô lập.
- **Integration Tests**: Kiểm tra API endpoints, DB, Auth, và **Latency Headers**.

### 2. Stress & Performance Testing
Sử dụng **K6** để kiểm tra giới hạn của hệ thống.
```javascript
// tests/stress/load-test.js
export const options = {
  stages: [
    { duration: '1m', target: 500 }, // Stress test với 500 users
  ],
  thresholds: {
    http_req_duration: ['p(95)<200'], // P95 latency must be < 200ms
  }
};
```
**Khi nào cần chạy:** Trước khi deploy các thay đổi lớn về Database hoặc hạ tầng (như Clustering/Caching).

### 3. Multi-core Testing (Clustering)
Khi chạy test trong môi trường Clustering:
- Đảm bảo các tác vụ Singleton (như Cron) không bị chạy lặp lại.
- Kiểm tra tính nhất quán dữ liệu giữa L1 Cache của các workers khác nhau.

---

## 📊 Coverage Requirements

```yaml
minimum_coverage:
  statements: 80%
  branches: 75%
  functions: 80%
  lines: 80%
```

---

## 🔧 Current Baseline (23/04/2026)

```yaml
current_status:
  npm_run_test: 301/301 passing ✅ (100% PASS)
  type_check: pass ✅
  lint: pass (7 warnings, 0 errors) ✅
  achievements:
    - All features: FULLY COMPLETED ✅
    - Multi-level Caching: L1 Memory + L2 Redis implemented.
    - Infrastructure: Node.js Clustering (Multi-core) enabled.
    - Hardening: K6 Stress Test scripts established.
    - Search: MySQL FULLTEXT search integrated.
```

---

## 🚀 Running Tests

```bash
# Functional tests
npm run test

# Performance/Stress tests (Requires K6)
k6 run tests/stress/load-test.js

# Coverage
npm run test:coverage
```

---

## ✅ Testing Checklist

- [ ] Unit & Integration tests passing (100%)
- [ ] 80%+ code coverage achieved
- [ ] **L1/L2 Cache Invalidation**: Verify both levels are cleared on write.
- [ ] **Clustering Health**: Verify all workers handle requests correctly.
- [ ] **Stress Test**: K6 test passes with < 1% error rate and P95 < 200ms.
- [ ] **Latency Budget**: Confirm request meets targets in `latency-budgets.ts`.

---

## 🔗 Related Workflows

- [[Feature-Build-Flow.md]] - Feature development process
- [[Latency-Optimization-Workflow.md]] - Performance optimization

---

*Category: Core | Status: Complete | Last Updated: 24/04/2026*
