# 🏗️ System Architecture Overview

#architecture #system #overview #tech-stack

> [!ABSTRACT] Tổng quan
> Tài liệu này mô tả kiến trúc tổng thể của hệ thống, luồng dữ liệu và cách các thành phần tương tác với nhau trong môi trường tối ưu hiệu năng cao.

---

## 🛠️ Technology Stack

### Frontend
- **Framework**: Next.js 16.2 (App Router)
- **UI Library**: React 19.2
- **State Management**: React Query v5
- **Styling**: Tailwind CSS v4 & Vanilla CSS
- **Animations**: GSAP & Framer Motion

### Backend (Optimized Phase 5)
- **Runtime**: Node.js 22+ (với **Native Clustering**)
- **Framework**: Fastify 4.28
- **Database**: MySQL 8.0+ (với **Advanced Features**)
  - Full-text Search (Natural Language & Boolean Mode)
  - Range Partitioning (100M+ rows support)
  - Read-Write Splitting (Master-Slave ready)
  - Advanced Indexing (Composite, Prefix, Functional)
  - JSON Optimization (Generated Columns)
  - **Performance Patterns**: SQL BatchLoader (N+1 removal), Cursor Pagination.
  - **Automated Audit**: Automated index & query optimization tools.
- **Caching**: Multi-level (**L1 Local** + **L2 Redis**)
- **Real-time**: @fastify/websocket
- **Testing**: Vitest & K6 (Stress Testing)
- **Monitoring**: Prometheus, Grafana & MySQL Performance Schema
- **Backup**: Automated daily backups with 30-day retention
- **Security**: Security audit & hardening implemented

---

## 🛰️ Luồng dữ liệu (Optimized Data Flow - Phase 5)

```mermaid
graph TD
    Client[Browser / Frontend] -->|HTTPS| CDN[Cloudflare / CDN]
    CDN -->|Forward| LB[Load Balancer]
    LB -->|Distribute| Cluster[Node.js Primary Process]
    
    subgraph Workers
        W1[Worker 1: Cron/Cache Warming]
        W2[Worker 2: API]
        W3[Worker 3: API]
        WN[Worker N: API]
    end
    
    Cluster -->|Fork| W1
    Cluster -->|Fork| W2
    Cluster -->|Fork| W3
    Cluster -->|Fork| WN

    W2 & W3 & WN -->|Write| Master[(MySQL Master)]
    W2 & W3 & WN -->|Read| Slave1[(MySQL Slave 1)]
    W2 & W3 & WN -->|Read| Slave2[(MySQL Slave 2)]
    Master -->|Replication| Slave1
    Master -->|Replication| Slave2
    
    W2 & W3 & WN -->|L1/L2 Cache| Redis[(Redis)]
    W2 & W3 & WN -->|Metrics| Prom[Prometheus]
    
    W1 -->|Daily Backup| Backup[(Backup Storage)]
    W1 -->|Partition Maintenance| Master
```

### 1. Request Lifecycle (Phase 5 - Advanced MySQL)
1. **Request** được CDN cache các tài nguyên tĩnh và Job listings công khai.
2. **Load Balancer** chuyển tiếp đến Node.js Cluster.
3. **Worker** được chọn sẽ kiểm tra **L1 Cache** nội bộ (<0.1ms).
4. Nếu L1 miss, worker kiểm tra **L2 Redis** (1-5ms).
5. Nếu cả 2 miss, worker thực hiện query:
   - **Write operations** → MySQL Master
   - **Read operations** → MySQL Slave (load balanced)
6. MySQL sử dụng các tính năng nâng cao:
   - **Full-text Search** cho tìm kiếm jobs (<100ms)
   - **Partitioned Tables** cho analytics (user_activity, search_history)
   - **Composite Indexes** cho query optimization
   - **JSON Generated Columns** cho flexible metadata
7. Kết quả được nạp ngược lại L2 và L1 để phục vụ các request sau.

### 2. Background Jobs
- **Daily Backup** (2 AM): Automated MySQL backup với compression
- **Weekly Cleanup**: Xóa backups cũ hơn 30 ngày
- **Monthly Partition Maintenance**: Tự động tạo partitions mới
- **Performance Monitoring**: Thu thập slow queries và index usage

---

## 🚀 Chiến lược triển khai (Deployment Strategy)

- **Scalability**: 
  - Hệ thống tự động scale theo số lượng CPU Cores nhờ cơ chế Clustering
  - MySQL Read-Write Splitting cho horizontal scaling
  - Partitioned tables hỗ trợ 100M+ rows
- **Monitoring**: 
  - Giám sát sức khỏe từng Worker qua Prometheus
  - MySQL Performance Schema tracking slow queries
  - Real-time pool metrics và connection monitoring
- **Resilience**: 
  - Tự động phục hồi Worker khi bị crash
  - Daily automated backups với 30-day retention
  - Master-Slave replication ready
- **Performance**:
  - Multi-level caching (L1 + L2)
  - Full-text search < 100ms
  - P99 query latency < 100ms
  - Connection pool optimization (50 connections, keep-alive enabled)

---

## 📊 MySQL Advanced Features

### Indexing Strategy
- **Composite Indexes**: Optimized for common query patterns (status + date)
- **Prefix Indexes**: Space-efficient for long VARCHAR columns
- **Functional Indexes**: Case-insensitive searches, date-based queries

### Partitioning
- **Range Partitioning**: By year for analytics tables
- **Tables**: user_activity, search_history, job_views
- **Automatic Maintenance**: Monthly partition creation job

### Search Optimization
- **Full-text Search**: Natural language and Boolean mode
- **JSON Optimization**: Generated columns for flexible metadata
- **Search Performance**: < 100ms response time

### High Availability
- **Read-Write Splitting**: Master for writes, Slaves for reads
- **Connection Pool**: Optimized settings (50 limit, 60s idle timeout)
- **Replication**: Binary log-based master-slave setup

### Monitoring & Maintenance
- **Performance Monitoring**: Slow queries, index usage, table I/O
- **Automated Backups**: Daily at 2 AM with compression
- **Security Audit**: Anonymous user removal, remote root disable
- **Retention Policy**: 30-day backup retention with weekly cleanup

---

## 🔗 Liên kết tài liệu
- [[03_Backend/01_Architecture/Architecture|Backend Architecture]] - Kiến trúc chi tiết
- [[05_Workflows/Backend/01_Core/MySQL-Monitoring-Maintenance|MySQL Monitoring]] - MySQL monitoring & maintenance
- [[06_Plans/Optimization/MySQL Advanced Plan|MySQL Advanced Plan]] - MySQL optimization plan
- [[05_Workflows/Backend/02_Optional/Latency-Optimization-Workflow|Performance Workflow]] - Quy trình tối ưu
- [[01_Project/Business Logic|Business Logic]] - Logic nghiệp vụ

---

*Last updated: 24/04/2026*
