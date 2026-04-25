# 🔍 SQL Optimization Workflow

> **Category:** Optional Workflow (Theo feature)  
> **Purpose:** Quy trình tối ưu hóa truy vấn SQL, quản lý index và monitor hiệu suất database.
> **Status:** ✅ Complete & Production Ready (2026-04-24)

---

## 📋 Workflow Overview

Workflow này cung cấp các công cụ và pattern để đảm bảo database luôn hoạt động ở hiệu suất cao nhất, tránh các lỗi phổ biến như N+1, Full Table Scan, và thiếu index.

```yaml
sql_optimization_workflow:
  - phase: analysis_tools
    tools: [EXPLAIN helper, Slow Query Log, Query Monitor Middleware]
    goal: Identify slow queries & N+1 problems
    
  - phase: index_optimization
    tools: [Index Audit Script, Index Maintenance Job]
    patterns: [Composite, Prefix, Functional, Covering Indexes]
    goal: Ensure optimal query paths
    
  - phase: query_patterns
    utilities: [BatchLoader, paginateByCursor]
    optimization: [Conditional Aggregation, Single-query Stats]
    goal: Eliminate N+1 and reduce query count
    
  - phase: operational_guardrails
    tools: [Cluster Helper, isFirstWorker Utility]
    goal: Manage side-effects in clustered environments (Worker 1 only)
```

---

## 🛠️ Query Analysis Tools

Sử dụng các công cụ này trong quá trình phát triển để kiểm tra hiệu suất query.

### 1. EXPLAIN Helper
Sử dụng `QueryAnalyzer` để phân tích query ngay trong code hoặc qua CLI.
- **CLI:** `npm run explain "SELECT * FROM jobs WHERE status = 'published'"`

### 2. Query Monitor Middleware
Tự động track số lượng và thời gian query trên mỗi request.
- **Headers:** `X-Query-Count`, `X-Query-Time`

---

## 🚀 Index Optimization Patterns

### 1. Index Audit
Chạy định kỳ để tìm unused, duplicate, hoặc low cardinality indexes.
- **Command:** `npm run audit:indexes`
- **Maintenance:** `npm run maintain:indexes` (Tự động chạy vào Chủ Nhật 2 AM trên Worker 1).

---

## 💡 Query Optimization Patterns

### 1. Eliminate N+1 với BatchLoader
Sử dụng `BatchLoader` để gộp nhiều query đơn lẻ thành một query IN(...).

### 2. Cursor Pagination
Sử dụng `BaseRepository.paginateByCursor()` thay vì OFFSET để tránh performance degrade trên tập dữ liệu lớn.

---

## 🛡️ Operational Guardrails (Clustering)

Khi triển khai hệ thống Cluster, cần tuân thủ quy tắc **Worker 1 Only** cho các tác vụ sau:
1.  **Maintenance Jobs**: Index maintenance, Partition rotation.
2.  **Backups**: Daily database dumps.
3.  **Global Logs**: Khởi tạo dịch vụ, đăng ký microservices.

**Hàm kiểm tra:**
```typescript
import { isFirstWorker } from '../utils/cluster-helper.js';
if (isFirstWorker()) { /* side effects here */ }
```

---

## 🎯 Target Performance
```
Query Type          P50      P95      P99
─────────────────────────────────────────
Simple SELECT       < 10ms   < 50ms   < 100ms
Pagination          < 10ms   < 50ms   < 100ms
```

---

## 🔗 Related Resources
- `src/utils/cluster-helper.ts`
- `src/utils/batch-loader.ts`
- [[MySQL-Monitoring-Maintenance.md]]

---

*Last Updated: 24/04/2026 | Cluster Side-effect Management Integrated ✅*
