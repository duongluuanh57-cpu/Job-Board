# 🤖 How to Use Backend Workflows with AI Agent

> **Purpose:** Hướng dẫn cách yêu cầu AI agent sử dụng workflows đúng cách

---

## 🎯 Cách yêu cầu Agent

### ✅ ĐÚNG - Yêu cầu rõ ràng

```
"Tạo API endpoint để create job. 
Hãy đọc và follow Backend workflows trong docs/05_Workflows/Backend/"
```

```
"Add caching cho job API. 
Đọc Caching-Workflow trong docs/05_Workflows/Backend/02_Optional/"
```

```
"Implement real-time notifications. 
Follow WebSocket-Workflow trong docs/05_Workflows/Backend/"
```

### ❌ SAI - Yêu cầu mơ hồ

```
"Tạo API endpoint để create job"
(Agent có thể không biết phải follow workflows)
```

```
"Add caching"
(Agent không biết đọc workflow nào)
```

---

## 📋 Templates để yêu cầu Agent

### Template 1: Feature mới
```
"[Mô tả feature]

Yêu cầu:
- Đọc và follow workflows trong docs/05_Workflows/Backend/
- Bắt đầu với README.md để xác định workflows cần đọc
- Follow patterns EXACTLY như trong workflows
- Ensure 80%+ test coverage
- 0 TypeScript errors, 0 lint errors"
```

### Template 2: CRUD API
```
"Tạo CRUD API cho [resource]

Yêu cầu:
- Đọc docs/05_Workflows/Backend/01_Core/CRUD-Operations.md
- Follow standard CRUD patterns
- Implement validation với Zod
- Write unit và integration tests
- Ensure 80%+ coverage"
```

### Template 3: Real-time feature
```
"Implement real-time [feature] với WebSocket

Yêu cầu:
- Đọc docs/05_Workflows/Backend/02_Optional/WebSocket-Workflow.md
- Integrate NotificationService
- Handle online/offline users
- Write WebSocket tests
- Follow testing checklist trong workflow"
```

### Template 4: Performance optimization
```
"Optimize [feature] với caching

Yêu cầu:
- Đọc docs/05_Workflows/Backend/02_Optional/Caching-Workflow.md
- Implement Cache-Aside pattern
- Set appropriate TTL
- Implement cache invalidation
- Test cache hit/miss scenarios"
```

### Template 5: Search feature
```
"Implement search cho [resource]

Yêu cầu:
- Đọc docs/05_Workflows/Backend/02_Optional/Search-Analytics-Workflow.md
- Implement full-text search
- Add advanced filtering
- Track search analytics
- Cache search results"
```

### Template 6: Database Optimization
```
"Optimize database performance cho [resource/table]

Yêu cầu:
- Đọc docs/05_Workflows/Backend/03_Global/Performance-Optimization.md
- Implement Advanced Indexing (Composite, Functional, Prefix)
- Check threshold và implement Partitioning nếu cần
- Verify hiệu năng bằng EXPLAIN và Benchmark"
```

---

## 🎯 Các câu lệnh hữu ích

### Yêu cầu Agent đọc workflows
```
"Trước khi implement, hãy đọc các workflows sau:
- docs/05_Workflows/Backend/01_Core/Feature-Build-Flow.md
- docs/05_Workflows/Backend/01_Core/Testing-Strategy.md
- docs/05_Workflows/Backend/01_Core/CRUD-Operations.md"
```

### Yêu cầu Agent follow patterns
```
"Follow EXACTLY patterns trong workflow files. 
Không tự ý thay đổi patterns."
```

### Yêu cầu Agent verify
```
"Sau khi implement, verify:
- npm run type-check (0 errors)
- npm run lint (0 errors)
- npm run test (100% pass)
- npm run test:coverage (80%+)"
```

### Yêu cầu Agent check workflows
```
"Check xem đã follow đủ requirements trong workflows chưa:
- Core workflows: Feature-Build-Flow, Testing-Strategy
- Optional workflows: [nếu có]
- Global workflows: Error-Handling, Request-Lifecycle"
```

---

## 📊 Workflow Decision Guide

**Giúp bạn quyết định nên yêu cầu agent đọc workflows nào:**

| Feature Type | Workflows cần đọc |
|--------------|-------------------|
| **CRUD API** | Feature-Build-Flow, Testing-Strategy, CRUD-Operations |
| **Multi-table operations** | + Transaction-Management |
| **Real-time notifications** | + WebSocket-Workflow |
| **Performance optimization** | + Caching-Workflow |
| **Search functionality** | + Search-Analytics-Workflow |
| **Database optimization** | + Performance-Optimization (Global) |
| **Service refactoring** | + Microservices-Workflow |
| **Production monitoring** | MySQL-Monitoring-Maintenance (Core) |
| **Data state/lifecycle** | + Data-State-Machine |

---

## ✅ Checklist khi yêu cầu Agent

- [ ] Mô tả rõ ràng feature cần implement
- [ ] Chỉ định workflows cần đọc (hoặc yêu cầu agent check README.md)
- [ ] Yêu cầu follow patterns EXACTLY
- [ ] Yêu cầu write tests với 80%+ coverage
- [ ] Yêu cầu verify: 0 TS errors, 0 lint errors, 100% tests pass
- [ ] Yêu cầu check workflows requirements

---

## 🎯 Examples

### Example 1: Create Job API
```
"Tạo API endpoint để create job với các fields: title, description, company_id, salary.

Yêu cầu:
1. Đọc docs/05_Workflows/Backend/README.md để xác định workflows
2. Follow Feature-Build-Flow và CRUD-Operations patterns
3. Implement validation với Zod
4. Write unit và integration tests
5. Ensure 80%+ coverage
6. Verify: 0 TS errors, 0 lint errors, 100% tests pass"
```

### Example 2: Add Caching
```
"Add Redis caching cho job API để improve performance.

Yêu cầu:
1. Đọc docs/05_Workflows/Backend/02_Optional/Caching-Workflow.md
2. Implement Cache-Aside pattern
3. Cache job details với TTL 5 minutes
4. Implement cache invalidation on update/delete
5. Write tests cho cache hit/miss scenarios
6. Verify cache hit rate >= 80%"
```

### Example 3: Real-time Notifications
```
"Implement real-time notifications khi job được published.

Yêu cầu:
1. Đọc docs/05_Workflows/Backend/02_Optional/WebSocket-Workflow.md
2. Integrate NotificationService
3. Send notification via WebSocket nếu user online
4. Store in DB nếu user offline
5. Write WebSocket connection tests
6. Follow testing checklist trong workflow"
```

---

## 🚨 Common Mistakes to Avoid

### ❌ Mistake 1: Không chỉ định workflows
```
"Tạo job API"
```
**Problem:** Agent không biết phải follow workflows nào

**Fix:**
```
"Tạo job API. Đọc và follow workflows trong docs/05_Workflows/Backend/"
```

### ❌ Mistake 2: Yêu cầu mơ hồ
```
"Add caching"
```
**Problem:** Agent không biết caching strategy nào

**Fix:**
```
"Add Redis caching. Đọc Caching-Workflow và implement Cache-Aside pattern"
```

### ❌ Mistake 3: Không yêu cầu tests
```
"Implement search feature"
```
**Problem:** Agent có thể skip tests

**Fix:**
```
"Implement search feature. Write tests với 80%+ coverage. Follow Testing-Strategy workflow"
```

### ❌ Mistake 4: Không yêu cầu verify
```
"Fix bug trong job API"
```
**Problem:** Agent không verify fix

**Fix:**
```
"Fix bug trong job API. Verify: 0 TS errors, 0 lint errors, all tests pass"
```

---

## 📚 Quick Reference

**Khi cần agent làm gì, yêu cầu đọc workflow tương ứng:**

- **Any feature** → `docs/05_Workflows/Backend/README.md`
- **CRUD** → `01_Core/CRUD-Operations.md`
- **Multi-table** → `01_Core/Transaction-Management.md`
- **Real-time** → `02_Optional/WebSocket-Workflow.md`
- **Caching** → `02_Optional/Caching-Workflow.md`
- **Search** → `02_Optional/Search-Analytics-Workflow.md`
- **Services** → `02_Optional/Microservices-Workflow.md`
- **Production monitoring** → `01_Core/MySQL-Monitoring-Maintenance.md`
- **Data state/lifecycle** → `01_Core/Data-State-Machine.md`

**Luôn yêu cầu:**
- Follow patterns EXACTLY
- Write tests (80%+ coverage)
- Verify: 0 errors, 100% tests pass

---

*Last Updated: 24/04/2026*  
*For: AI Agent Usage*
