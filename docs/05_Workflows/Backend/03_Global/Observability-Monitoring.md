# 📊 Observability & Monitoring

> **Category:** Global Workflow (Auto-apply)  
> **Purpose:** Logging, metrics, và monitoring cho mọi request  
> **Auto-apply:** Yes - Tự động áp dụng cho mọi operation

---

## 📋 Observability Pillars

```yaml
observability:
  - logging:
      purpose: Record events and errors
      tool: Pino (structured logging)
      
  - metrics:
      purpose: Track performance and usage
      tool: Prometheus
      
  - tracing:
      purpose: Track request flow across components
      tool: Distributed Tracing (X-Trace-Id + Spans)
```

---

## 📝 Logging Strategy

### Log Levels
```yaml
log_levels:
  - fatal: System crash, requires immediate attention
  - error: Error occurred, needs investigation
  - warn: Warning, potential issue
  - info: Important events (user actions, state changes)
  - debug: Detailed information for debugging
  - trace: Very detailed information
```

### What to Log
```typescript
// Request start
req.log.info({
  method: req.method,
  url: req.url,
  user_id: req.user?.id,
  request_id: req.id,
}, 'Request started');

// Business events
logger.info({
  user_id: userId,
  job_id: jobId,
  action: 'job_created',
}, 'Job created successfully');

// Errors
logger.error({
  error: error.message,
  stack: error.stack,
  user_id: req.user?.id,
  request_id: req.id,
}, 'Failed to create job');
```

---

## 📊 Metrics Strategy

### Key Metrics
```yaml
metrics:
  - http_requests_total:
      type: Counter
      labels: [method, path, status]
      
  - http_request_duration_ms:
      type: Histogram
      labels: [method, route, status_code]
      buckets: [1, 5, 10, 25, 50, 100, 250, 500, 1000]
      
  - db_query_duration_ms:
      type: Histogram
      labels: [operation, table]
      buckets: [1, 5, 10, 25, 50, 100, 250, 500]
      
  - cache_operation_duration_ms:
      type: Histogram
      labels: [operation, hit]
      buckets: [0.1, 0.5, 1, 2, 5, 10, 25, 50]
      
  - cache_hit_rate:
      type: Gauge
      calculation: hits / (hits + misses)
      
  - active_connections:
      type: Gauge
      description: Current active connections

  - latency_budget_violations_total:
      type: Counter
      labels: [method, route, budget_type]
      description: Count of requests exceeding their defined latency budget ✅
```

### Collecting Metrics
```typescript
import { metrics } from '../utils/metrics';

// Track request
metrics.httpRequestsTotal.inc({
  method: req.method,
  path: req.routerPath,
  status: reply.statusCode,
});

// Track duration
const end = metrics.httpRequestDuration.startTimer();
// ... handle request ...
end({ method: req.method, path: req.routerPath });
```

---

### Distributed Tracing
Hệ thống sử dụng `X-Trace-Id` để đồng nhất logs và traces:
- **Trace ID**: Định danh duy nhất cho cả request.
- **Span ID**: Định danh cho từng unit công việc (DB, Cache, External API).

```typescript
// Header response
X-Trace-Id: "uuid-v4"
Server-Timing: "db;dur=10.5, cache;dur=2.1, total;dur=50.2"
```

### Trace & Span Context
```typescript
// Start a span
const spanId = tracingService.startSpan(req, 'process-payment');
try {
  // logic
} finally {
  tracingService.endSpan(spanId);
}
```

### User Context
```typescript
// Include user context in logs
logger.info({
  user_id: req.user?.id,
  user_role: req.user?.role,
  request_id: req.id,
}, 'User action');
```

### Profiling & Diagnostic Signals
Để phân tích sâu các vấn đề về hiệu năng và bộ nhớ trong runtime:
- **V8 CPU Profiler**: Sử dụng `npm run profile` để collect dữ liệu thực thi. Dữ liệu này giúp xác định các "hot functions" chiếm nhiều CPU.
- **Heap Snapshot Signal**: Gửi tín hiệu `SIGUSR2` (`kill -USR2 <pid>`) để server tự động capture heap snapshot. Rất hữu ích để tìm memory leaks mà không cần debugger đính kèm.
- **On-demand Snapshots**: Hệ thống tự động tạo snapshot khi phát hiện các điều kiện đặc biệt (nếu được cấu hình trong `src/utils/profiler.ts`).

---

## 🎯 Monitoring Dashboards

### Key Dashboards
```yaml
dashboards:
  - api_performance:
      metrics:
        - Request rate (req/s)
        - Response time (p50, p95, p99)
        - Error rate (%)
        - Success rate (%)
        
  - database_performance:
      metrics:
        - Query duration (p50, p95, p99)
        - Connection pool usage
        - Slow queries count
        
  - cache_performance:
      metrics:
        - Hit rate (%)
        - Miss rate (%)
        - Operation duration
        - Memory usage
        
  - business_metrics:
      metrics:
        - Jobs created (count)
        - Applications submitted (count)
        - Active users (count)
        - Conversion rate (%)
```

3. **Latency Monitoring (High Resolution)**
- **Millisecond Metrics**: Sử dụng `http_request_duration_ms` để đo độ trễ chi tiết.
- **Sub-timing**: Theo dõi riêng biệt thời gian của DB (`db_query_duration_ms`) và Cache (`cache_operation_duration_ms`).
- **Server-Timing Header**: Cho phép quan sát hiệu năng trực tiếp từ client-side.

---

## 🛠️ Implementation Checklist

## 🚨 Alerting Rules

```yaml
  - latency_budget_p99_violation:
      condition: latency_budget_violations_total{budget_type="p99"} > 0
      severity: critical
      action: Immediate investigation of the endpoint causing P99 breach ✅

  - latency_budget_p95_violation:
      condition: rate(latency_budget_violations_total{budget_type="p95"}[5m]) > 0.1
      severity: warning
      action: Review endpoint performance; potential degradation ✅
```

---

## 📝 Best Practices

### ✅ DO:
- Log all important events
- Include context (user_id, request_id)
- Use structured logging (JSON)
- Track key metrics
- Set up alerts for critical issues
- Monitor performance continuously
- Mask sensitive data in logs

### ❌ DON'T:
- Don't log sensitive data (passwords, tokens)
- Don't log too much (performance impact)
- Don't ignore warnings
- Don't skip error logging
- Don't forget to include context

---

## 🔗 Related Workflows

- [[Error-Handling.md]] - Error handling and logging
- [[Request-Lifecycle.md]] - Request execution flow
- [[Performance-Optimization.md]] - Performance monitoring

---

*Category: Global | Auto-apply: Yes | Required: Always*
