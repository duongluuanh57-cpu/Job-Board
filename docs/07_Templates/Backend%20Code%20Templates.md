# 🛠️ Backend Code Templates

#backend #template #code #fastify #typescript

> [!ABSTRACT] Mục đích
> Tuyển tập các mẫu code (Copy-Paste) chuẩn hóa cho hệ thống Backend Fastify. Đảm bảo 100% Type-safe và đúng kiến trúc Repository-Service-Route.

---

## 2. Repository Template (với Full-text Search)
```typescript
// src/repositories/[feature].repository.ts
export class [Feature]Repository extends BaseRepository<[Feature]Row> {
  async search(query: string) {
    const [rows] = await this.pool.execute(
      `SELECT * FROM ${this.tableName} 
       WHERE MATCH(title, description) AGAINST(? IN NATURAL LANGUAGE MODE)
       AND deleted_at IS NULL`,
      [query]
    );
    return rows;
  }
}
```

## 3. Service Template (Multi-level Caching)
```typescript
// src/services/[feature].service.ts
export class [Feature]Service {
  async getDetails(id: number, req?: FastifyRequest) {
    // getOrSet tự động handle L1 (Memory) -> L2 (Redis) -> DB
    return await cacheService.getOrSet(
      `[feature]:${id}`,
      () => this.repo.findById(id),
      3600, // 1 hour TTL
      req   // Truyền request để track latency budget
    );
  }
}
```

## 8. Migration Template (Full-text & Index)
```sql
-- migrations/[timestamp]_[name].sql
CREATE TABLE IF NOT EXISTS `table_name` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `title` VARCHAR(255) NOT NULL,
  `content` TEXT,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `deleted_at` TIMESTAMP NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Thêm Full-text Index cho tìm kiếm tối ưu
ALTER TABLE `table_name` ADD FULLTEXT INDEX idx_search (`title`, `content`);
```

## 12. WebSocket Handler (Phase 4 Standard)
```typescript
// src/routes/ws/[feature].ts
// Lưu ý: handler nhận trực tiếp 'socket' từ @fastify/websocket
app.get('/ws/[feature]', { websocket: true }, (socket, req) => {
  socket.on('message', (message) => {
    const data = JSON.parse(message.toString());
    socket.send(JSON.stringify({ type: 'ack', data }));
  });
  
  socket.on('close', () => {
    // Cleanup logic
  });
});
```

## 14. Cluster-aware Worker Logic
```typescript
// Sử dụng để chạy tác vụ chỉ trên một worker duy nhất trong Cluster
import cluster from 'node:cluster';

if (cluster.isWorker && cluster.worker?.id === 1) {
  // Chỉ chạy trên Worker 1 (ví dụ: Cron jobs, Cache Warming)
  console.log('Worker 1: Starting background tasks...');
}
```

---

## 🚀 SQL Performance Patterns (New)

### 19. Generic BatchLoader Template (N+1 Solution)
```typescript
// src/utils/batch-loader.ts
import { logger } from './logger.js';

export class BatchLoader<K, V> {
  private cache = new Map<K, V>();
  private queue = new Set<K>();
  private resolveMap = new Map<K, ((value: V | null) => void)[]>();
  private timer: NodeJS.Timeout | null = null;

  constructor(
    private batchFn: (keys: K[]) => Promise<Map<K, V>>,
    private delayMs: number = 1
  ) {}

  async load(key: K): Promise<V | null> {
    if (this.cache.has(key)) return this.cache.get(key)!;

    return new Promise((resolve) => {
      // Add to resolution queue
      if (!this.resolveMap.has(key)) {
        this.resolveMap.set(key, []);
      }
      this.resolveMap.get(key)!.push(resolve);
      this.queue.add(key);

      // Schedule batch execution
      if (!this.timer) {
        this.timer = setTimeout(() => this.executeBatch(), this.delayMs);
      }
    });
  }

  private async executeBatch() {
    const keys = Array.from(this.queue);
    this.queue.clear();
    this.timer = null;

    if (keys.length === 0) return;

    try {
      const results = await this.batchFn(keys);
      
      for (const key of keys) {
        const val = results.get(key) || null;
        if (val) this.cache.set(key, val);
        
        const resolvers = this.resolveMap.get(key) || [];
        resolvers.forEach(resolve => resolve(val));
        this.resolveMap.delete(key);
      }
    } catch (error) {
      logger.error('BatchLoader execution failed', error);
      keys.forEach(key => {
        const resolvers = this.resolveMap.get(key) || [];
        resolvers.forEach(resolve => resolve(null));
      });
      this.resolveMap.clear();
    }
  }
}
```

### 20. Cursor-based Pagination Template
```typescript
// src/repositories/base.repository.ts
async paginateByCursor(options: {
  cursor?: string;
  limit?: number;
  orderField?: string;
  direction?: 'ASC' | 'DESC';
  where?: string;
  params?: any[];
}) {
  const { 
    cursor, 
    limit = 20, 
    orderField = 'id', 
    direction = 'DESC',
    where = '1=1',
    params = []
  } = options;

  let query = `SELECT * FROM ${this.tableName} WHERE ${where}`;
  const queryParams = [...params];

  if (cursor) {
    const operator = direction === 'DESC' ? '<' : '>';
    query += ` AND ${orderField} ${operator} ?`;
    queryParams.push(cursor);
  }

  query += ` ORDER BY ${orderField} ${direction} LIMIT ?`;
  queryParams.push(limit + 1); // Fetch one extra to check for next page

  const [rows] = await this.pool.execute<T[]>(query, queryParams);
  
  const hasNextPage = rows.length > limit;
  const items = hasNextPage ? rows.slice(0, limit) : rows;
  const nextCursor = hasNextPage ? String(items[items.length - 1][orderField as keyof T]) : null;

  return {
    items,
    nextCursor,
    hasNextPage
  };
}
```

---
*Last updated: 24/04/2026*
*Version: 1.2.0 (Optimized & Cluster-ready)*
