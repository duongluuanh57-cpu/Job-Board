# 📑 Backend Workflows - Quick Index

> **Quick navigation** cho tất cả Backend workflows  
> **FOR AI AGENTS:** Use this index to quickly find and read the correct workflows

---

## 🤖 Agent Quick Start

**CRITICAL INSTRUCTIONS FOR AI AGENTS:**

1. **ALWAYS start here** when working on Backend features
2. **Use the decision matrix below** to determine which workflows to read
3. **Read the workflow files BEFORE implementing** - don't guess the patterns
4. **Follow the patterns EXACTLY** as documented in the workflow files

---

## 🎯 Agent Decision Matrix

**Use this matrix to quickly determine which workflows to read:**

| User Task | Core Workflows (MUST READ) | Optional Workflows (IF NEEDED) | Global (AUTO-APPLY) |
|-----------|---------------------------|-------------------------------|---------------------|
| **Any feature** | Feature-Build-Flow ⭐<br>Standards-Conventions ⭐<br>Testing-Strategy ⭐ | - | All Global workflows 🌐 |
| **CRUD API** | + CRUD-Operations ⭐ | - | All Global workflows 🌐 |
| **Multi-table ops** | + Transaction-Management ⭐ | - | All Global workflows 🌐 |
| **Real-time feature** | Feature-Build-Flow ⭐<br>Testing-Strategy ⭐ | WebSocket-Workflow 🔧 | All Global workflows 🌐 |
| **Performance issue** | Feature-Build-Flow ⭐<br>Testing-Strategy ⭐ | Caching-Integration 🌐<br>Caching-Workflow 🔧 | All Global workflows 🌐 |
| **Search feature** | Feature-Build-Flow ⭐<br>Testing-Strategy ⭐ | Search-Analytics-Workflow 🔧 | All Global workflows 🌐 |
| **Performance/Latency** | Feature-Build-Flow ⭐<br>Testing-Strategy ⭐ | Latency-Optimization-Workflow 🔧<br>Caching-Workflow 🔧 | All Global workflows 🌐 |
| **Service refactor** | Feature-Build-Flow ⭐<br>Testing-Strategy ⭐ | Microservices-Workflow 🔧 | All Global workflows 🌐 |
| **Database Optimiz.** | Feature-Build-Flow ⭐<br>Testing-Strategy ⭐ | SQL-Optimization-Workflow 🔧<br>Performance-Optimization 🌐<br>Search-Analytics-Workflow 🔧<br>Database-Scaling-Workflow 🔧 | All Global workflows 🌐 |
| **Database Scaling** | Feature-Build-Flow ⭐ | Database-Scaling-Workflow 🔧 | All Global workflows 🌐 |
| **Production Monitoring** | MySQL-Monitoring-Maintenance ⭐ | SQL-Optimization-Workflow 🔧 | All Global workflows 🌐 |

**Legend:**
- ⭐ = MUST READ before starting
- 🔧 = READ if feature needs this capability
- 🌐 = AUTO-APPLY (reference when needed)

---

## 📋 Workflow Categories

### 1. Core Workflows (Bắt buộc) ⭐
**AGENT: READ THESE BEFORE STARTING ANY FEATURE**

Workflows cơ bản mà mọi feature đều phải tuân theo:

| Workflow | Purpose | When Agent Must Read | Key Patterns |
|----------|---------|---------------------|--------------|
| [Feature Build Flow](01_Core/Feature-Build-Flow.md) | Quy trình build và test feature | **ALWAYS** - Every feature | research → database → logic → API → test |
| [Standards & Conventions](01_Core/Standards-Conventions.md) | Naming, structure, BigInt patterns | **ALWAYS** - Initial setup/Refactor | kebab-case, PascalCase, BigInt string conversion |
| [Testing Strategy](01_Core/Testing-Strategy.md) | Unit, integration, coverage | **ALWAYS** - Every feature | 70% unit, 25% integration, 80%+ coverage |
| [CRUD Operations](01_Core/CRUD-Operations.md) | Standard CRUD patterns | When implementing CRUD | validate → check → execute → respond |
| [Transaction Management](01_Core/Transaction-Management.md) | Database transactions | When multi-table ops | db.transaction(async (trx) => {...}) |
| [MySQL Monitoring & Maintenance](01_Core/MySQL-Monitoring-Maintenance.md) | Performance monitoring, backup/recovery, security | Production deployment & maintenance | monitoring → backup → security |

**Agent Action:**
```yaml
before_any_feature:
  - READ: Feature-Build-Flow.md (MANDATORY)
  - READ: Standards-Conventions.md (MANDATORY)
  - READ: Testing-Strategy.md (MANDATORY)
  - IF_CRUD: READ CRUD-Operations.md
  - IF_MULTI_TABLE: READ Transaction-Management.md
```

---

### 2. Optional Workflows (Theo feature) 🔧
**AGENT: READ WHEN FEATURE NEEDS THESE CAPABILITIES**

Workflows tùy chọn, chỉ áp dụng khi feature cần:

| Workflow | Purpose | When Agent Must Read | Key Integration |
|----------|---------|---------------------|-----------------|
| [WebSocket Workflow](02_Optional/WebSocket-Workflow.md) | Real-time notifications | When real-time needed | notificationService.create() |
| [Caching Workflow](02_Optional/Caching-Workflow.md) | Redis caching | When caching needed | cacheService.getOrSet() |
| [Search & Analytics](02_Optional/Search-Analytics-Workflow.md) | Full-text search, tracking | When search/analytics needed | searchService.search() |
| [Microservices](02_Optional/Microservices-Workflow.md) | Service patterns | When service boundaries needed | serviceRegistry.register() |
| [Latency Optimization](02_Optional/Latency-Optimization-Workflow.md) | Performance & Latency | When performance critical | Server-Timing headers |
| [SQL Optimization](02_Optional/SQL-Optimization-Workflow.md) | Query & Index Performance | When DB performance critical | BatchLoader, EXPLAIN, Metrics |
| [Database Scaling](02_Optional/Database-Scaling-Workflow.md) | Replication & RW Splitting | When scaling database | Master-Slave, RW Splitting |

**Agent Action:**
```yaml
check_feature_needs:
  - IF_REAL_TIME: READ WebSocket-Workflow.md
  - IF_CACHING: READ Caching-Workflow.md
  - IF_SEARCH: READ Search-Analytics-Workflow.md
  - IF_SERVICES: READ Microservices-Workflow.md
  - IF_LATENCY: READ Latency-Optimization-Workflow.md
  - IF_SQL_OPT: READ SQL-Optimization-Workflow.md
```

---

### 3. Global Workflows (Auto-apply) 🌐
**AGENT: FOLLOW THESE FOR EVERY REQUEST/OPERATION**

Workflows tự động áp dụng cho mọi request/operation:

| Workflow | Purpose | When Agent Must Apply | Key Rules |
|----------|---------|----------------------|-----------|
| [Request Lifecycle](03_Global/Request-Lifecycle.md) | Request execution flow | **ALWAYS** - Every endpoint | auth → validate → authorize → execute |
| [Error Handling](03_Global/Error-Handling.md) | Error handling strategy | **ALWAYS** - Every error | Use correct HTTP status codes |
| [Observability](03_Global/Observability-Monitoring.md) | Logging, metrics | **ALWAYS** - Every operation | Log with context (user_id, request_id) |
| [Resilience](03_Global/Resilience-Fallback.md) | Error resilience | **ALWAYS** - Every error | Automatic fallback (e.g. Redis -> Memory) |
| [Caching Integration](03_Global/Caching-Integration.md) | Unified CacheService setup | When performance critical | Use CacheService & Middleware |
| [Performance](03_Global/Performance-Optimization.md) | Performance best practices | **ALWAYS** - When applicable | Cache, paginate, optimize queries |

**Agent Action:**
```yaml
every_request:
  - FOLLOW: Request-Lifecycle.md (auth → validate → authorize → execute)
  - FOLLOW: Error-Handling.md (correct status codes)
  - FOLLOW: Observability-Monitoring.md (logging with context)
  - FOLLOW: Caching-Integration.md (Redis patterns)
  - CONSIDER: Performance-Optimization.md (caching, pagination)
```

---

### 4. Reference & Templates (04_Reference/) 📝

Tài liệu tham khảo và các mẫu code chuẩn:

| Workflow | Purpose | When Agent Must Read |
|----------|---------|---------------------|
| [Coding Templates](04_Reference/Coding-Templates.md) | Standard code patterns | When implementing handlers, repositories, or transactions |

**Agent Action:**
```yaml
reference:
  - READ: Coding-Templates.md (When starting implementation)
```

---

## 🚀 Agent Implementation Guide

**Follow these steps when implementing a feature:**

### Step 1: Analyze Task & Identify Workflows
```yaml
agent_receives_task:
  - action: Analyze user request
  - determine:
      - feature_type: CRUD? Real-time? Search? Service?
      - complexity: Single table? Multi-table? Complex logic?
      - capabilities_needed: Caching? WebSocket? Analytics?
  
  - list_workflows_to_read:
      core: [Feature-Build-Flow, Testing-Strategy, ...]
      optional: [WebSocket-Workflow, ...] (if needed)
      global: [All - auto-apply]
```

### Step 2: Read Workflows BEFORE Coding
```yaml
read_workflows:
  - core_workflows:
      - READ: 01_Core/Feature-Build-Flow.md (ALWAYS)
      - READ: 01_Core/Standards-Conventions.md (ALWAYS)
      - READ: 01_Core/Testing-Strategy.md (ALWAYS)
      - READ: 01_Core/CRUD-Operations.md (if CRUD)
      - READ: 01_Core/Transaction-Management.md (if multi-table)
  
  - optional_workflows:
      - READ: 02_Optional/WebSocket-Workflow.md (if real-time)
      - READ: 02_Optional/Caching-Workflow.md (if caching)
      - READ: 02_Optional/Search-Analytics-Workflow.md (if search)
      - READ: 02_Optional/Microservices-Workflow.md (if services)
      - READ: 02_Optional/Latency-Optimization-Workflow.md (if performance)
  
  - note: "Don't guess patterns - read the workflow files and [Coding Templates](04_Reference/Coding-Templates.md)!"
```

### Step 3: Implement Following Patterns
```yaml
implement:
  - follow_feature_build_flow:
      - research_patterns: Check existing code
      - database_layer: Migrations, schema
      - domain_logic: Service layer
      - api_interface: Routes, validation
      - testing_loop: Write tests
  
  - follow_testing_strategy:
      - unit_tests: 70% coverage
      - integration_tests: 25% coverage
      - total_coverage: 80%+ required
  
  - apply_global_workflows:
      - error_handling: Correct HTTP status codes
      - request_lifecycle: auth → validate → authorize → execute
      - observability: Log with context
      - performance: Cache, paginate, optimize
```

### Step 4: Verify Implementation
```yaml
verify:
  - run_checks:
      - npm run type-check: Must be 0 errors
      - npm run lint: Must be 0 errors
      - npm run test: Must be 100% pass
      - npm run test:coverage: Must be 80%+
  
  - verify_workflows:
      - core_requirements: All met
      - optional_requirements: All met (if used)
      - global_requirements: Error handling, logging correct
  
  - verify_patterns:
      - code_style: Matches existing code
      - patterns: Follows workflow patterns exactly
      - tests: Comprehensive coverage
```

---

## 🔍 Quick Search by Task Type

**Agent: Use this to quickly find relevant workflows**

### Task: "Create a new API endpoint"
```yaml
workflows_to_read:
  - 01_Core/Feature-Build-Flow.md (MUST)
  - 01_Core/Testing-Strategy.md (MUST)
  - 01_Core/CRUD-Operations.md (if CRUD)
  - 03_Global/Request-Lifecycle.md (reference)
  - 03_Global/Error-Handling.md (reference)
```

### Task: "Add real-time notifications"
```yaml
workflows_to_read:
  - 01_Core/Feature-Build-Flow.md (MUST)
  - 01_Core/Testing-Strategy.md (MUST)
  - 02_Optional/WebSocket-Workflow.md (MUST)
  - 03_Global/* (reference)
```

### Task: "Optimize performance with caching"
```yaml
workflows_to_read:
  - 01_Core/Feature-Build-Flow.md (MUST)
  - 01_Core/Testing-Strategy.md (MUST)
  - 02_Optional/Caching-Workflow.md (MUST)
  - 02_Optional/Latency-Optimization-Workflow.md (MUST)
  - 03_Global/Performance-Optimization.md (reference)
```

### Task: "Add search functionality"
```yaml
workflows_to_read:
  - 01_Core/Feature-Build-Flow.md (MUST)
  - 01_Core/Testing-Strategy.md (MUST)
  - 02_Optional/Search-Analytics-Workflow.md (MUST)
  - 03_Global/* (reference)
```

### Task: "Optimize database with indexes/partitioning"
```yaml
workflows_to_read:
  - 01_Core/Feature-Build-Flow.md (MUST)
  - 01_Core/Testing-Strategy.md (MUST)
  - 02_Optional/SQL-Optimization-Workflow.md (MUST - Query/Index optimization tools)
  - 03_Global/Performance-Optimization.md (MUST - Advanced indexing, partitioning details)
  - 02_Optional/Search-Analytics-Workflow.md (if search needed)
```

### Task: "Setup production monitoring and maintenance"
```yaml
workflows_to_read:
  - 01_Core/MySQL-Monitoring-Maintenance.md (MUST)
  - 02_Optional/SQL-Optimization-Workflow.md (MUST - Analysis & optimization tools)
  - 03_Global/Observability-Monitoring.md (reference)
  - 03_Global/Performance-Optimization.md (reference)
```

### Task: "Add full-text search functionality"
```yaml
workflows_to_read:
  - 01_Core/Feature-Build-Flow.md (MUST)
  - 01_Core/Testing-Strategy.md (MUST)
  - 02_Optional/Search-Analytics-Workflow.md (MUST - FULLTEXT implementation)
  - 03_Global/Performance-Optimization.md (reference - FULLTEXT examples)
```

### Task: "Fix a bug"
```yaml
workflows_to_read:
  - 01_Core/Feature-Build-Flow.md (testing_loop section)
  - 01_Core/Testing-Strategy.md (MUST)
  - 03_Global/Error-Handling.md (reference)
  - 03_Global/Observability-Monitoring.md (reference)
  - 02_Optional/Latency-Optimization-Workflow.md (for timeouts/performance bugs)
```

### Task: "Refactor to services"
```yaml
workflows_to_read:
  - 01_Core/Feature-Build-Flow.md (MUST)
  - 01_Core/Testing-Strategy.md (MUST)
  - 02_Optional/Microservices-Workflow.md (MUST)
  - 02_Optional/Latency-Optimization-Workflow.md (if performance needed)
  - 03_Global/* (reference)
```

---

## 🚀 Quick Start Guide

### Khi bắt đầu feature mới:

1. **Đọc Core Workflows** (Bắt buộc)
   - [ ] [Feature Build Flow](01_Core/Feature-Build-Flow.md)
   - [ ] [Standards & Conventions](01_Core/Standards-Conventions.md)
   - [ ] [Testing Strategy](01_Core/Testing-Strategy.md)

2. **Chọn Optional Workflows** (Nếu cần)
   - [ ] Real-time? → [WebSocket Workflow](02_Optional/WebSocket-Workflow.md)
   - [ ] Caching? → [Caching Workflow](02_Optional/Caching-Workflow.md)
   - [ ] Search? → [Search & Analytics](02_Optional/Search-Analytics-Workflow.md)
   - [ ] Latency? → [Latency Optimization](02_Optional/Latency-Optimization-Workflow.md)
   - [ ] SQL Optimiz.? → [SQL Optimization](02_Optional/SQL-Optimization-Workflow.md)
   - [ ] Services? → [Microservices](02_Optional/Microservices-Workflow.md)

3. **Global Workflows tự động áp dụng** (Không cần đọc trước)
   - ✅ Request Lifecycle
   - ✅ Error Handling
   - ✅ Observability
   - ✅ Performance

---

## 📊 Workflow Decision Tree

```
Feature mới?
  │
  ├─→ Đọc: Feature Build Flow ⭐
  │
  ├─→ CRUD? → Đọc: CRUD Operations ⭐
  │
  ├─→ Multi-table? → Đọc: Transaction Management ⭐
  │
  ├─→ Real-time? → Đọc: WebSocket Workflow 🔧
  │
  ├─→ Performance? → Đọc: Caching Workflow 🔧
  │
  ├─→ Search? → Đọc: Search & Analytics 🔧
  │
  ├─→ Latency? → Đọc: Latency Optimization 🔧
  │
  ├─→ SQL Optimiz.? → Đọc: SQL Optimization 🔧
  │
  └─→ Services? → Đọc: Microservices 🔧

Global workflows tự động áp dụng 🌐
```

---

## 📊 Workflow Decision Tree (For Agents)

**Agent: Use this decision tree to determine workflows:**

```
User Task Received
  │
  ├─→ ALWAYS READ:
  │   ├─ 01_Core/Feature-Build-Flow.md ⭐
  │   └─ 01_Core/Testing-Strategy.md ⭐
  │
  ├─→ IF CRUD (Create/Read/Update/Delete):
  │   └─ READ: 01_Core/CRUD-Operations.md ⭐
  │
  ├─→ IF Multi-table operations:
  │   └─ READ: 01_Core/Transaction-Management.md ⭐
  │
  ├─→ IF Real-time notifications needed:
  │   └─ READ: 02_Optional/WebSocket-Workflow.md 🔧
  │
  ├─→ IF Caching/Performance optimization:
  │   └─ READ: 02_Optional/Caching-Workflow.md 🔧
  │
  ├─→ IF Search or Analytics:
  │   └─ READ: 02_Optional/Search-Analytics-Workflow.md 🔧
  │
  ├─→ IF Service boundaries/architecture:
  │   └─ READ: 02_Optional/Microservices-Workflow.md 🔧
  │
  ├─→ IF Latency/Performance optimization:
  │   └─ READ: 02_Optional/Latency-Optimization-Workflow.md 🔧
  │
  ├─→ IF SQL Optimization/Performance:
  │   └─ READ: 02_Optional/SQL-Optimization-Workflow.md 🔧
  │
  └─→ ALWAYS APPLY (reference when needed):
      ├─ 03_Global/Request-Lifecycle.md 🌐
      ├─ 03_Global/Error-Handling.md 🌐
      ├─ 03_Global/Observability-Monitoring.md 🌐
      └─ 03_Global/Performance-Optimization.md 🌐

Then:
  1. Read identified workflow files
  2. Follow patterns exactly
  3. Implement feature
  4. Write tests (80%+ coverage)
  5. Verify: 0 TS errors, 0 lint errors, 100% tests pass
```

---

## 🎯 Agent Checklist

**Before completing any feature, verify:**

```yaml
core_workflows_checklist:
  feature_build_flow:
    - [ ] Researched existing patterns
    - [ ] Database layer implemented (if needed)
    - [ ] Domain logic implemented
    - [ ] API interface implemented
    - [ ] Testing loop completed
    - [ ] All checks pass (type-check, lint, test)
  
  testing_strategy:
    - [ ] Unit tests written (70% of tests)
    - [ ] Integration tests written (25% of tests)
    - [ ] Code coverage >= 80%
    - [ ] All tests passing (100%)
  
  crud_operations (if applicable):
    - [ ] Input validation with Zod
    - [ ] Correct HTTP status codes
    - [ ] Consistent response format
    - [ ] Soft delete (not hard delete)
  
  transaction_management (if applicable):
    - [ ] Using db.transaction() for multi-table ops
    - [ ] Error handling with rollback
    - [ ] Atomic operations ensured

optional_workflows_checklist (if used):
  websocket (if applicable):
    - [ ] NotificationService integrated
    - [ ] Online/offline handling
    - [ ] WebSocket connection tested
  
  caching (if applicable):
    - [ ] CacheService integrated
    - [ ] Cache keys defined
    - [ ] Cache invalidation implemented
    - [ ] TTL set appropriately
  
  search_analytics (if applicable):
    - [ ] SearchService or AnalyticsService integrated
    - [ ] Async tracking (don't block requests)
    - [ ] Caching implemented
  
  microservices (if applicable):
    - [ ] Service registered
    - [ ] Circuit breaker used
    - [ ] Health checks implemented

global_workflows_checklist:
  error_handling:
    - [ ] Correct HTTP status codes (400, 401, 403, 404, 422, 500)
    - [ ] Consistent error format: { error: "message" }
    - [ ] Errors logged with context
  
  request_lifecycle:
    - [ ] Authentication checked (if required)
    - [ ] Input validation with Zod
    - [ ] Authorization checked (if required)
    - [ ] Business logic executed
    - [ ] Response format consistent
  
  observability:
    - [ ] Important events logged
    - [ ] Context included (user_id, request_id)
    - [ ] Sensitive data masked
  
  performance:
    - [ ] Caching used where appropriate
    - [ ] Efficient database queries (check Performance-Optimization.md)
    - [ ] Minimal external API calls
    - [ ] Database optimization applied (if applicable):
        - [ ] Indexes created (composite, prefix, functional)
        - [ ] Partitioning considered for large tables (> 1M rows)
        - [ ] FULLTEXT search for text search (instead of LIKE)
        - [ ] BatchLoader used to eliminate N+1 queries
        - [ ] Cursor-based pagination for large sets
        - [ ] Optimized aggregations with SUM(CASE WHEN...)
        - [ ] Read-write splitting for high load
    - **Coverage**: 95%+ (core business logic)
    - **Performance**: <200ms P95 response time (Budget enforcement active) ✅
    - **Hardening**: 100% Type-safe (0 any), 301/301 Tests Passed ✅
    - **Database Optimizations**: ✅
      - Advanced Indexing (Composite, Prefix, Functional) ✅
      - Table Partitioning (Range by year, Auto-maintenance) ✅
      - JSON & Full-Text Search (Generated columns, FULLTEXT, Boolean Mode) ✅
      - Connection Pool Optimization (Read-write splitting, Load balancing) ✅

### 🚫 Anti-Patterns (Don'ts)
- **KHÔNG** dùng `any` trong TypeScript. Luôn định nghĩa interface/type rõ ràng.
- **KHÔNG** để lộ Secret Keys hoặc dữ liệu nhạy cảm (password, token) trong Logs.
- **KHÔNG** gọi trực tiếp database từ Controller/Handler. Phải qua Service/Repository.
- **KHÔNG** bỏ qua lỗi (swallow errors). Luôn dùng `try/catch` với logging đầy đủ.
- **KHÔNG** để App sập khi Redis lỗi. Phải có cơ chế Fallback (đã có trong CacheService).
```

---

## 🔍 Search by Topic

### Authentication & Authorization
- [Request Lifecycle](03_Global/Request-Lifecycle.md) - Authentication flow
- [Error Handling](03_Global/Error-Handling.md) - 401/403 errors

### Database
- [CRUD Operations](01_Core/CRUD-Operations.md) - Basic CRUD
- [Transaction Management](01_Core/Transaction-Management.md) - Transactions
- [Performance](03_Global/Performance-Optimization.md) - DB optimization (Advanced indexing, Partitioning, FULLTEXT ✅)
- [SQL Optimization](02_Optional/SQL-Optimization-Workflow.md) - Analysis, Indexing, BatchLoader ✅
- [Search & Analytics](02_Optional/Search-Analytics-Workflow.md) - Full-text search implementation ✅

### Testing
- [Testing Strategy](01_Core/Testing-Strategy.md) - Unit, integration, E2E
- [Feature Build Flow](01_Core/Feature-Build-Flow.md) - Testing loop

### Performance & Latency
- [Caching Workflow](02_Optional/Caching-Workflow.md) - Redis caching
- [Latency Optimization](02_Optional/Latency-Optimization-Workflow.md) - Server-Timing, sub-timing
- [Performance](03_Global/Performance-Optimization.md) - Optimization tips

### Real-time
- [WebSocket Workflow](02_Optional/WebSocket-Workflow.md) - WebSocket, notifications

### Search & Analytics
- [Search & Analytics](02_Optional/Search-Analytics-Workflow.md) - Full-text search, tracking

### Architecture
- [Microservices](02_Optional/Microservices-Workflow.md) - Service patterns

### Monitoring
- [Observability](03_Global/Observability-Monitoring.md) - Logging, metrics
- [Error Handling](03_Global/Error-Handling.md) - Error logging

---

## 📚 Related Documentation

- [Coding Templates](04_Reference/Coding-Templates.md) - Standard code patterns
- [Architecture Guide](../../03_Backend/Architecture-skills-backend-alls.md) - Architecture patterns

---

## 🔴 Critical Instructions for AI Agents

**IMPORTANT: How to use these workflows correctly**

### ❌ WRONG Approach:
```yaml
wrong_approach:
  - agent_receives_task: "Create a job API endpoint"
  - agent_thinks: "I know how to do this"
  - agent_implements: Without reading workflows
  - result: Code doesn't follow project patterns ❌
```

### ✅ CORRECT Approach:
```yaml
correct_approach:
  - agent_receives_task: "Create a job API endpoint"
  
  - agent_identifies_workflows:
      - core: [Feature-Build-Flow, Testing-Strategy, CRUD-Operations]
      - optional: []
      - global: [All - auto-apply]
  
  - agent_reads_workflows:
      - READ: 01_Core/Feature-Build-Flow.md
      - READ: 01_Core/Testing-Strategy.md
      - READ: 01_Core/CRUD-Operations.md
      - REFERENCE: 03_Global/* when needed
  
  - agent_implements:
      - Follow patterns from workflows EXACTLY
      - Use code examples from workflows
      - Follow testing requirements
  
  - agent_verifies:
      - Run all checks (type-check, lint, test)
      - Verify workflow requirements met
      - Ensure 80%+ coverage
  
  - result: Code follows project patterns perfectly ✅
```

### 🎯 Key Rules for Agents:

1. **ALWAYS read workflows BEFORE coding**
   - Don't guess patterns
   - Don't assume you know the project style
   - Read the actual workflow files

2. **Follow patterns EXACTLY**
   - Use the code examples provided
   - Match the structure shown
   - Don't deviate unless necessary

3. **Verify against checklists**
   - Use the checklists in this INDEX
   - Ensure all requirements met
   - Run all verification steps

4. **When in doubt, read more**
   - If unclear, read the workflow again
   - Check related workflows
   - Look at existing code examples

5. **Document what actually changed**
   - Distinguish runtime/backend fixes from test-harness-only fixes
   - Update `docs/03_Backend/Testing Guide.md` and the relevant workflow docs after major testing stability changes

---

*Last Updated: 24/04/2026*  
*Total Workflows: 15 (5 Core + 5 Optional + 5 Global)*  
*Agent-Optimized: Yes ✅*
*MySQL Advanced Optimizations Complete ✅ | All 301 Tests Passing ✅*
*Monitoring & Maintenance: Production Ready ✅*
