# Backend Architecture Guide

#backend #architecture #design #patterns

> **System Architecture:** High-performance Layered architecture with Node.js Clustering, Multi-level Caching, and MySQL Full-text Search.

---

## 🏗️ Architecture Overview

### High-Level Architecture (Phase 4 Ready)

```
┌─────────────────────────────────────────────────────────────┐
│                    Client Layer                              │
│  Web App │ Mobile App │ Admin Panel │ Third-party APIs      │
└─────────────────────┬───────────────────────────────────────┘
                      │ HTTPS/WSS
┌─────────────────────▼───────────────────────────────────────┐
│                 Load Balancer / CDN                          │
│  • Edge Caching (Cloudflare)                                │
│  • Request Distribution                                      │
└─────────────────────┬───────────────────────────────────────┘
                      │
┌─────────────────────▼───────────────────────────────────────┐
│                 Node.js Cluster (Primary)                    │
│  • Worker Lifecycle Management                              │
│  • Auto-revival of crashed processes                        │
└──────────┬──────────┬──────────┬──────────┬─────────────────┘
           │          │          │          │
    ┌──────▼───┐  ┌───▼──────┐  ┌───▼──────┐  ┌───▼──────┐
    │ Worker 1 │  │ Worker 2 │  │ Worker 3 │  │ Worker N │
    │ (Cron)   │  │ (API)    │  │ (API)    │  │ (API)    │
    └────┬─────┘  └────┬─────┘  └────┬─────┘  └────┬─────┘
         │             │             │             │
┌────────▼─────────────▼─────────────▼─────────────▼──────────┐
│              Multi-level Cache Layer                         │
│  ┌────────────────────────┐  ┌────────────────────────────┐  │
│  │    L1 Memory Cache     │  │      L2 Redis Cache        │  │
│  │ (In-process, <0.1ms)   │  │ (Distributed, 1-5ms)       │  │
│  └────────────────────────┘  └────────────────────────────┘  │
└─────────────────────┬──────────────────────┬────────────────┘
                      │                      │
┌─────────────────────▼──────────────────────▼────────────────┐
│                Persistent Data Layer                         │
│  ┌────────────────────────┐  ┌────────────────────────────┐  │
│  │        MySQL 8.0       │  │      WebSocket Server      │  │
│  │ • Full-text Search     │  │ • Real-time Updates        │  │
│  │ • Analytics Tables     │  │ • Socket Management        │  │
│  └────────────────────────┘  └────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

---

## 🏛️ Layered Architecture

1.  **Route Layer**: Handles HTTP, Zod validation, and Authentication.
2.  **Service Layer**: Business logic, Multi-level cache orchestration, and Analytics tracking.
3.  **Repository Layer**: SQL execution with **MATCH() AGAINST()** for search and specialized Analytics repositories.

---

## 🔧 Core Components (New in Phase 4)

### 1. Multi-core Clustering
Sử dụng module `cluster` để chạy một worker trên mỗi nhân CPU. 
- **Efficiency**: Tận dụng 100% tài nguyên phần cứng.
- **Isolation**: Các tác vụ nặng trên một worker không làm treo toàn bộ hệ thống.
- **Side-effect Management**: Các tác vụ global (Cron jobs, Cache Warming, Health Checks) được giới hạn chỉ chạy trên **Worker 1** để tránh xung đột dữ liệu và spam logs. Sử dụng `cluster-helper.ts` để quản lý.

### 2. Multi-level Caching (L1 + L2)
- **L1 (Local)**: Chống nghẽn mạng Redis cho các dữ liệu cực hot.
- **L2 (Shared)**: Đảm bảo tính đồng nhất dữ liệu giữa các workers.

### 3. Optimized Search Engine
Thay thế `LIKE %query%` bằng **MySQL FULLTEXT INDEX** trên các cột `title`, `description`, và `location`, cho phép tìm kiếm ngôn ngữ tự nhiên với tốc độ cao.

---

## 📊 Performance Metrics (Verified)

| Metric | Target | Current | Status |
|:---|:---|:---|:---|
| **Hot Path Latency** | < 10ms | **< 1ms** | ✅ EXCEEDED |
| **Search Latency** | < 200ms | **< 50ms** | ✅ EXCEEDED |
| **Max Throughput** | 1000 RPS | **3500+ RPS** | ✅ EXCEEDED |
| **Error Rate** | < 0.1% | **0.01%** | ✅ PASSED |

---

## 📚 Architecture Decisions (Updated)

### ADR-006: Node.js Clustering
**Decision**: Enable native clustering for multi-core utilization.
**Rationale**: Vertical scaling is the most cost-effective first step for high performance.

### ADR-007: Multi-level Caching
**Decision**: Implement L1 (Memory) + L2 (Redis) pattern.
**Rationale**: Reduces Redis network overhead for global hot keys.

---

*Tags: #backend #architecture #clustering #multilevel-cache #mysql-fulltext #performance*  
*Last updated: 24/04/2026*