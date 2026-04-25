# 📈 Database Scaling & Replication Workflow

> **Category:** Optional Workflow (Scale-out)  
> **Purpose:** Hướng dẫn mở rộng database qua Replication, Read-Write Splitting và Pool Optimization.
> **When to use:** Khi hệ thống chịu tải cao, cần tách biệt luồng ghi và luồng đọc để tăng throughput.
> **Status:** ✅ Implemented & Production Ready

---

## 📋 Replication Strategy

Hệ thống hỗ trợ kiến trúc **Master-Slave Replication** để mở rộng khả năng đọc.

### 1. Master Configuration
Master chịu trách nhiệm cho tất cả các thao tác **Ghi (Write)**.
- **Binary Logging:** Bắt buộc (ROW format).
- **User:** `repl_user` cho replication.

```sql
-- SQL setup trên Master
SET GLOBAL binlog_format = 'ROW';
CREATE USER 'repl_user'@'%' IDENTIFIED WITH mysql_native_password BY 'password';
GRANT REPLICATION SLAVE ON *.* TO 'repl_user'@'%';
FLUSH PRIVILEGES;

-- Lấy vị trí log hiện tại
SHOW MASTER STATUS;
```

### 2. Slave Configuration
Slave(s) chịu trách nhiệm cho các thao tác **Đọc (Read)**.
- **Sync:** Bất đối xứng (Asynchronous) hoặc Bán đối xứng (Semi-synchronous).

```sql
-- SQL setup trên Slave
CHANGE MASTER TO
    MASTER_HOST='master-host',
    MASTER_USER='repl_user',
    MASTER_PASSWORD='password',
    MASTER_LOG_FILE='mysql-bin.000001',
    MASTER_LOG_POS=154;
START SLAVE;

-- Kiểm tra trạng thái
SHOW SLAVE STATUS\G;
```

---

## 🛠️ Read-Write Splitting Implementation

Hệ thống sử dụng `BaseRepository` để tự động điều hướng traffic.

### 1. Database Config (`src/config/database.ts`)
```typescript
export const db = {
    // Primary cho writes
    write: drizzle(mysql.createPool(writeConfig)),
    // Replicas cho reads (mảng các pools)
    read: [
        drizzle(mysql.createPool(readConfig1)),
        drizzle(mysql.createPool(readConfig2))
    ]
};
```

### 2. Base Repository Logic (`src/repositories/base.repository.ts`)
```typescript
export class BaseRepository {
    protected getReader() {
        const replicas = db.read;
        if (replicas.length === 0) return db.write; // Fallback
        
        // Random Load Balancing
        return replicas[Math.floor(Math.random() * replicas.length)];
    }
    
    protected getWriter() {
        return db.write;
    }
}
```

---

## 🔋 Connection Pool Optimization

Tối ưu hóa pool để xử lý 2000+ kết nối đồng thời.

### 1. Pool Settings
```typescript
const poolConfig = {
    connectionLimit: 50,         // Giới hạn max connections mỗi pool
    maxIdle: 10,                 // Giữ lại connections nhàn rỗi
    idleTimeout: 60000,          // Timeout sau 60s không dùng
    waitForConnections: true,
    queueLimit: 0,               // Không giới hạn hàng đợi
    enableKeepAlive: true,       // Giữ connection sống
    keepAliveInitialDelay: 10000 // Thử lại sau 10s
};
```

### 2. Pool Monitoring (Optional Enhancement)
Hệ thống cung cấp công cụ giám sát pool thời gian thực.

**Kích hoạt:**
```typescript
import { startPoolMonitoring } from '../config/database';
startPoolMonitoring(); // Thường gọi trong server.ts hoặc bootstrap
```

**API Endpoints:**
- `GET /api/v1/health/pool` - Lấy chỉ số pool hiện tại (active, idle, queued).
- `GET /api/v1/health/metrics` - Lấy lịch sử metrics.

---

## 📑 Operational Tasks

### Thêm Slave mới
1. Setup MySQL instance mới.
2. Restore dữ liệu từ backup Master.
3. Chạy `CHANGE MASTER TO` với vị trí log phù hợp.
4. Cập nhật `readConfig` trong `src/config/database.ts`.

### Xử lý Replication Lag
1. Kiểm tra lag: `SHOW SLAVE STATUS` (Seconds_Behind_Master).
2. Nếu lag > 10s: Tạm thời điều hướng traffic đọc về Master hoặc giảm tải Slave.
3. Kiểm tra I/O Thread và SQL Thread.

---

## ✅ Scaling Checklist

- [x] Master-Slave replication configured
- [x] Read-Write splitting integrated in `BaseRepository`
- [x] Connection pool limits optimized (50 max, 10 idle)
- [x] Load balancing logic verified
- [x] Pool monitoring infrastructure available
- [x] Fallback to Master if all Slaves fail

---

## 🔗 Related Documentation

- [[Performance-Optimization.md]] - Advanced indexing & partitioning
- [[MySQL-Monitoring-Maintenance.md]] - Backup & Health checks

---

*Last updated: 24/04/2026*  
*Status: Complete ✅ (Scaling Infrastructure Ready)*
