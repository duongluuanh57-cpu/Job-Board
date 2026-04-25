# Testing & Quality Assurance Guide

#backend #testing #vitest #k6 #quality #tdd

> **Purpose:** Chiến lược kiểm thử toàn diện cho Backend API, từ Unit Test đến Stress Test.

---

## 📊 Testing Overview (Phase 4 Ready)

### Test Statistics

| Metric | Value | Status |
|:---|:---|:---|
| **Total Tests (Vitest)** | 301 | ✅ 100% Pass |
| **Stress Test (K6)** | 3500+ RPS | ✅ Verified |
| **Clustering Validation** | Multi-core | ✅ Pass |
| **Test Coverage** | 95%+ (core logic) | ✅ High |

### Test Distribution

```
Functional Testing (Vitest)
├── Unit Tests (91 tests)
├── Integration Tests (210 tests)
└── WebSocket Tests (10 tests)

Performance Testing (K6)
├── Load Test (Steady state)
├── Stress Test (Peak load)
└── Spike Test (Sudden burst)
```

---

## 🚀 Performance & Infrastructure Testing (New in Phase 4)

### 1. K6 Stress Testing
Hệ thống sử dụng K6 để giả lập tải thực tế từ người dùng.
- **Location**: `tests/stress/load-test.js`
- **Target**: Duy trì P95 < 200ms dưới tải 1000 VU (Virtual Users).
- **Key Metrics**: `http_req_duration`, `http_req_failed`, `iterations`.

### 2. Cluster Validation
Kiểm tra khả năng tự phục hồi của các workers:
- Gửi tín hiệu `SIGTERM` đến một worker.
- Kiểm tra xem Primary process có tự động `fork()` lại worker mới không.
- Đảm bảo không làm gián đoạn các kết nối hiện tại (Graceful Shutdown).

---

## 🔧 Static Analysis & Clean Code Gates

Trước khi đẩy code, bắt buộc vượt qua các "cổng" sau:

```bash
# 1. Type Check
npm run type-check

# 2. Linting
npm run lint

# 3. Unit & Integration Tests
npm run test:all
```

---

## ✅ Progress Tracking

- [x] Unit Testing Framework (Vitest)
- [x] Integration Test Infrastructure
- [x] WebSocket Test Modernization
- [x] **Phase 3**: Performance Optimization (SHA-256, FULLTEXT)
- [x] **Phase 4**: Infrastructure & Scalability (Clustering, Stress Test) ✅
- [x] 100% Pass Rate Achievement (301/301) ✅

---

*Last updated: 23/04/2026*  
*Version: 1.5.0 (Full Performance & Stress Testing Ready)*
