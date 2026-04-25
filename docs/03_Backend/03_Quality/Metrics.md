---
tags:
  - backend
  - metrics
  - prometheus
  - quality
  - alerts
created: 2025-01-15
updated: 2026-04-22
---

# Backend Metrics & Alerts

## Metrics Thu thập

### 1. HTTP Request Metrics
- `http_requests_total`: Tổng số HTTP requests (method, route, status_code)
- `http_request_duration_ms`: Thời gian xử lý HTTP requests (P50, P95, P99) - High Resolution ✅
- `http_requests_in_progress`: Số lượng requests đang xử lý

### 2. Database Metrics
- `db_query_duration_ms`: Thời gian thực thi database queries (High Resolution)
- `database_connections_active`: Số lượng database connections đang active

### 3. Latency Budgets (New Phase 2) ✅
- `latency_budget_violations_total`: Tổng số lần vi phạm hạn mức độ trễ (method, route, budget_type: p50/p95/p99)

### 3. Authentication Metrics
- `authentication_attempts_total`: Tổng số lần thử auth (success/failure)

### 4. Rate Limiting Metrics
- `rate_limit_hits_total`: Tổng số lần hit rate limit

### 5. Node.js Default Metrics
- CPU/Memory usage, event loop lag, active handles.

## PromQL Queries hữu ích

### Request Rate (RPS)
```promql
sum(rate(http_requests_total[5m]))
```

### Error Rate (%)
```promql
sum(rate(http_requests_total{status_code=~"5.."}[5m])) / sum(rate(http_requests_total[5m])) * 100
```

### Latency (95th Percentile)
```promql
histogram_quantile(0.95, sum(rate(http_request_duration_ms_bucket[5m])) by (le))
```

### Budget Violation Rate
```promql
sum(rate(latency_budget_violations_total[5m])) by (route, budget_type)
```

## Alert Definitions

| Alert | Threshold | Duration | Severity |
|-------|-----------|----------|----------|
| `BackendServiceDown` | Service unavailable | 1m | Critical |
| `BackendHighErrorRate` | Error rate > 5% | 5m | Warning |
| `BackendCriticalErrorRate` | Error rate > 10% | 2m | Critical |
| `BackendHighLatency` | P95 > 200ms | 5m | Warning |
| `BackendLatencyBudgetP99` | P99 violation count > 0 | 1m | Critical |
| `BackendLatencyBudgetP95` | P95 violation count > 5 | 5m | Warning |
| `BackendBruteForceAttack` | > 10 failures/sec | 2m | Critical |
| `BackendHighMemoryUsage` | > 512MB | 10m | Warning |

## Liên kết
- [[02_Engineering/Monitoring]] - Monitoring Architecture & Setup
- [[03_Quality/Testing]] - Backend Testing Strategy
- [[01_Architecture/API]] - API Reference
