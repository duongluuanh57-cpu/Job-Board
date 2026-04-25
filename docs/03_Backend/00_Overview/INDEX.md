# Backend Documentation Index

#backend #documentation #index

> **Complete documentation for Backend API** - Production-ready Fastify REST API with Node.js Clustering, Multi-level Caching, and MySQL Full-text Search.

---

## 📊 Current Status (24/04/2026)

### ✅ Production Ready & Hardened
- **Infrastructure**: Node.js Clustering (Multi-core utilization) ✅
- **Caching**: Multi-level (L1 Memory + L2 Redis) ✅
- **Search**: MySQL FULLTEXT indexed search ✅
- **Stress Testing**: K6 verified (3500+ RPS, P95 < 200ms) ✅
- **Optimizations**: SQL BatchLoader & Cursor Pagination ✅
- **Tests**: 322/322 passing (100% pass rate) ✅
- **Phase 4 Status**: SQL Optimization Plan COMPLETE (24/04/2026) ✅
- **TypeScript**: 100% Type-safe (tsc pass) ✅

---

## 📚 Documentation Structure

### 🏗️ Core Documentation

| Document | Purpose | Status | Last Updated |
|----------|---------|--------|--------------|
| **[Architecture Guide](../01_Architecture/Architecture.md)** | System design, Clustering, Tiered Cache | ✅ Phase 4 | 2026-04-23 |
| **[Database Schema](../01_Architecture/Database.md)** | FULLTEXT, Analytics, Notifications tables | ✅ Phase 4 | 2026-04-23 |
| **[API Reference](../01_Architecture/API.md)** | Complete API endpoints with examples | ✅ Complete | 2026-04-22 |
| **[Setup Guide](../04_Setup/Setup.md)** | Development environment setup | ✅ Complete | 2026-04-20 |

### 🔒 Security & Performance

| Document | Purpose | Status | Last Updated |
|----------|---------|--------|--------------|
| **[Multi-level Caching](../02_Engineering/Caching.md)** | L1/L2 strategies, Invalidation, Patterns | ✅ Complete | 2026-04-23 |
| **[SQL Optimization](../02_Engineering/SQL-Optimization.md)** | Query analysis, Indexing, BatchLoader | ✅ Complete | 2026-04-24 |
| **[Monitoring](../02_Engineering/Monitoring.md)** | Prometheus, K6 Stress Test, Cluster Monitoring | ✅ Complete | 2026-04-24 |
| **[Security Guide](../02_Engineering/Security.md)** | JWT, RBAC, Rate limiting | ✅ Complete | 2026-04-20 |

---

## 🏗️ System Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                    Load Balancer / CDN                      │
└─────────────────────┬───────────────────────────────────────┘
                      │
┌─────────────────────▼───────────────────────────────────────┐
│                 Node.js Cluster workers                     │
│        (Worker 1: Cron/Warming | Worker N: API)             │
└──────────┬──────────┬──────────┬──────────┬─────────────────┘
           │          │          │          │
┌──────────▼──────────▼──────────▼──────────▼─────────────────┐
│              Multi-level Cache Layer                        │
│     L1 Memory (<0.1ms)  <───>  L2 Redis (1-5ms)             │
└─────────────────────┬───────────────────────────────────────┘
                      │
┌─────────────────────▼───────────────────────────────────────┐
│                Persistent Data Layer                        │
│        MySQL 8.0 (Full-text) | WebSocket (Real-time)        │
└─────────────────────────────────────────────────────────────┘
```

---

## 📊 Key Metrics (Verified)

- **Hot Path Latency**: **< 1ms** (L1 Cache Hit)
- **Throughput**: **3500+ requests/sec** (Clustered)
- **Search Efficiency**: **80% faster** than standard LIKE queries
- **Cache Hit Rate**: **90%+** (Tiered L1+L2)
- **Database P95**: **< 50ms** (Optimized)
- **Test Pass Rate**: **100%** (322 tests) ✅

---

## 🔗 Architecture to Workflow Mapping

Để thuận tiện cho Agent và Kỹ sư, dưới đây là bản đồ kết nối giữa **Reference (03_Backend)** và **How-to (05_Workflows)**:

| Technical Domain | Engineering Reference (The "Why") | Operational Workflow (The "How") |
|------------------|-----------------------------------|----------------------------------|
| **Database** | [Database Schema](../01_Architecture/Database.md) | [CRUD-Operations](../../05_Workflows/Backend/01_Core/CRUD-Operations.md) |
| **Performance** | [SQL Optimization](../02_Engineering/SQL-Optimization.md) | [SQL-Optimization-Workflow](../../05_Workflows/Backend/02_Optional/SQL-Optimization-Workflow.md) |
| **Caching** | [Multi-level Caching](../02_Engineering/Caching.md) | [Caching-Integration](../../05_Workflows/Backend/03_Global/Caching-Integration.md) |
| **Observability**| [Monitoring](../02_Engineering/Monitoring.md) | [Observability-Monitoring](../../05_Workflows/Backend/03_Global/Observability-Monitoring.md) |
| **Security** | [Security Guide](../02_Engineering/Security.md) | [Error-Handling](../../05_Workflows/Backend/03_Global/Error-Handling.md) |

---

*Tags: #backend #documentation #index #clustering #performance #scalability #mysql #redis #systematic*  
*Last updated: 24/04/2026*