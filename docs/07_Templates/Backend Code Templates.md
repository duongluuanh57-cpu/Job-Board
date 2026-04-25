# 🛠️ Backend Code Templates

#backend #template #code #fastify #typescript

> [!ABSTRACT] Mục đích
> Tuyển tập 12 mẫu code (Copy-Paste) chuẩn hóa cho hệ thống Backend Fastify. Đảm bảo 100% Type-safe và đúng kiến trúc Repository-Service-Route.

---

## 1. Model / Type Template
```typescript
// src/types/[feature].ts
export interface [Feature]Row extends RowDataPacket {
  id: number;
  name: string;
  status: 'active' | 'inactive';
  created_at: Date;
  updated_at: Date;
  deleted_at: Date | null;
}

export interface Create[Feature]Data {
  name: string;
  status?: string;
}
```

## 2. Repository Template (with Advanced MySQL Features)
```typescript
// src/repositories/[feature].repository.ts
import { BaseRepository } from './base.repository.js';
import { [Feature]Row } from '../types/[feature].js';

export class [Feature]Repository extends BaseRepository<[Feature]Row> {
  constructor(pool?: any) {
    super('[table_name]', pool);
  }
  
  // Basic query with composite index
  async findByName(name: string): Promise<[Feature]Row | null> {
    const [rows] = await this.pool.execute<[Feature]Row[]>(
      `SELECT * FROM ${this.tableName} WHERE name = ? AND deleted_at IS NULL`,
      [name]
    );
    return rows[0] || null;
  }
  
  // Full-text search (Natural Language Mode)
  async searchByText(query: string, limit: number = 20): Promise<[Feature]Row[]> {
    const [rows] = await this.pool.execute<[Feature]Row[]>(
      `SELECT 
        *,
        MATCH(name, description) AGAINST(? IN NATURAL LANGUAGE MODE) as relevance
      FROM ${this.tableName}
      WHERE MATCH(name, description) AGAINST(? IN NATURAL LANGUAGE MODE)
        AND deleted_at IS NULL
      ORDER BY relevance DESC
      LIMIT ?`,
      [query, query, limit]
    );
    return rows;
  }
  
  // Full-text search (Boolean Mode)
  async searchBoolean(query: string, limit: number = 20): Promise<[Feature]Row[]> {
    const [rows] = await this.pool.execute<[Feature]Row[]>(
      `SELECT * FROM ${this.tableName}
      WHERE MATCH(name, description) AGAINST(? IN BOOLEAN MODE)
        AND deleted_at IS NULL
      LIMIT ?`,
      [query, limit]
    );
    return rows;
  }
  
  // Query with JSON generated column
  async findByJsonField(fieldValue: string): Promise<[Feature]Row[]> {
    const [rows] = await this.pool.execute<[Feature]Row[]>(
      `SELECT * FROM ${this.tableName}
      WHERE json_field_generated = ?
        AND deleted_at IS NULL`,
      [fieldValue]
    );
    return rows;
  }
  
  // Read-Write splitting: Use read replica for heavy queries
  async getAnalytics(startDate: Date, endDate: Date): Promise<any[]> {
    const reader = this.getReader(); // Use read replica
    const [rows] = await reader.execute(
      `SELECT 
        DATE(created_at) as date,
        COUNT(*) as count
      FROM ${this.tableName}
      WHERE created_at BETWEEN ? AND ?
        AND deleted_at IS NULL
      GROUP BY DATE(created_at)
      ORDER BY date DESC`,
      [startDate, endDate]
    );
    return rows;
  }
}
```

## 3. Service Template (with Advanced Caching)
```typescript
// src/services/[feature].service.ts
import { [Feature]Repository } from '../repositories/[feature].repository.js';
import { cacheService, CacheKeys } from './cache.service.js';
import { AppError } from '../utils/errors.js';

export class [Feature]Service {
  private repo = new [Feature]Repository();

  async getDetails(id: number) {
    // getOrSet đã bao gồm Single-Flight & XFetch internally
    return await cacheService.getOrSet(
      `[feature]:${id}`,
      () => this.repo.findById(id),
      3600 // 1 hour TTL
    );
  }

  async update(id: number, data: any) {
    const updated = await this.repo.update(id, data);
    // Luôn Invalidate cache sau khi update thành công
    await cacheService.del(`[feature]:${id}`);
    return updated;
  }

  async delete(id: number) {
    await this.repo.softDelete(id);
    // Luôn Invalidate cache sau khi delete thành công
    await cacheService.del(`[feature]:${id}`);
  }
}
```

## 4. Route Handler (Typed)
```typescript
// src/routes/[feature].ts
import { RouteHandler, APIResponse } from '../types/api.js';

export const get[Feature]Handler: RouteHandler<{ id: string }, unknown, unknown, APIResponse<Data>> = async (req, reply) => {
  const service = new [Feature]Service();
  const data = await service.getDetails(parseInt(req.params.id));
  return reply.send({ data });
};
```

## 5. Zod Schema Template
```typescript
// src/routes/[feature].ts
import { z } from 'zod';

export const create[Feature]Schema = z.object({
  name: z.string().min(3).max(255),
  status: z.enum(['active', 'inactive']).default('active'),
});
```

## 6. Vitest Unit Test
```typescript
// tests/unit/[feature].service.test.ts
import { describe, it, expect, vi } from 'vitest';

describe('[Feature]Service', () => {
  it('should handle logic correctly', async () => {
    // Arrange & Act & Assert
  });
});
```

## 7. Vitest Integration Test
```typescript
// tests/integration/[feature].test.ts
import { describe, it, expect } from 'vitest';
import { buildTestApp } from '../helpers/test-app';

describe('[Feature] API', () => {
  it('GET /api/v1/[feature] should return 200', async () => {
    const app = await buildTestApp();
    const res = await app.inject({ method: 'GET', url: '/api/v1/[feature]' });
    expect(res.statusCode).toBe(200);
  });
});
```

## 8. Migration Template (with Advanced MySQL Features)
```sql
-- migrations/[timestamp]_[name].sql

-- Basic table with composite index
CREATE TABLE IF NOT EXISTS `table_name` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(255) NOT NULL,
  `description` TEXT,
  `status` ENUM('active', 'inactive') DEFAULT 'active',
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `deleted_at` DATETIME NULL DEFAULT NULL,
  
  -- Composite index (Equality → Range → Sort)
  INDEX idx_status_created (status, created_at),
  
  -- Prefix index for long text
  INDEX idx_name_prefix (name(50)),
  
  -- Full-text search index
  FULLTEXT INDEX ft_name_description (name, description)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Add functional index (MySQL 8.0+)
ALTER TABLE `table_name` 
ADD INDEX idx_name_lower ((LOWER(name)));

-- Table with JSON and generated columns
CREATE TABLE IF NOT EXISTS `table_with_json` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(255) NOT NULL,
  `metadata` JSON,
  
  -- Generated columns from JSON
  `category` VARCHAR(100) AS (metadata->>'$.category') STORED,
  `priority` INT AS (metadata->>'$.priority') STORED,
  
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  -- Index on generated columns
  INDEX idx_category (category),
  INDEX idx_priority (priority)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Partitioned table for analytics (Range by year)
CREATE TABLE IF NOT EXISTS `analytics_table` (
  `id` BIGINT AUTO_INCREMENT,
  `user_id` INT NOT NULL,
  `event_type` VARCHAR(50) NOT NULL,
  `metadata` JSON,
  `created_at` DATETIME NOT NULL,
  
  PRIMARY KEY (id, created_at),
  INDEX idx_user_event (user_id, event_type),
  INDEX idx_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
PARTITION BY RANGE (YEAR(created_at)) (
  PARTITION p2024 VALUES LESS THAN (2025),
  PARTITION p2025 VALUES LESS THAN (2026),
  PARTITION p2026 VALUES LESS THAN (2027),
  PARTITION p_future VALUES LESS THAN MAXVALUE
);
```

## 9. Plugin Template
```typescript
// src/plugins/[name].ts
import fp from 'fastify-plugin';

export default fp(async (app) => {
  app.decorate('myFunc', () => {});
});
```

## 10. Middleware / Hook Template
```typescript
// src/middleware/[name].ts
export const myHook = async (request, reply) => {
  if (!request.headers.auth) {
    throw new UnauthorizedError();
  }
};
```

## 11. Custom Error Template
```typescript
// src/utils/errors.ts
export class MySpecificError extends AppError {
  constructor(message = 'Message') {
    super(message, 400, 'MY_CODE');
  }
}
```

## 12. WebSocket Handler Template
```typescript
// src/routes/ws/[feature].ts
import { FastifyInstance } from 'fastify';

export default async function [Feature]WS(app: FastifyInstance) {
  app.get('/ws/[feature]', { websocket: true }, (connection, req) => {
    connection.socket.on('message', (message) => {
      const data = JSON.parse(message.toString());
      // Handle incoming message
      connection.socket.send(JSON.stringify({ type: 'ack', data }));
    });
  });
}
```

## 13. Microservice Communicator Template
```typescript
// src/services/service-communicator.ts
import { circuitBreaker } from './circuit-breaker.js';
import { serviceRegistry } from './service-registry.js';

export class [Target]ServiceClient {
  async fetchData() {
    return circuitBreaker.execute(async () => {
      const service = serviceRegistry.discover('[target-service]');
      const response = await fetch(`${service.url}/api/v1/data`);
      return response.json();
    });
  }
}
```

---

## 🚀 MySQL Advanced Features Templates

### 14. Full-Text Search Service Template
```typescript
// src/services/search.service.ts
export class SearchService {
  private repo = new [Feature]Repository();
  
  async search(query: string, options: {
    mode?: 'natural' | 'boolean';
    filters?: Record<string, any>;
    limit?: number;
  } = {}): Promise<any[]> {
    const { mode = 'natural', filters = {}, limit = 20 } = options;
    
    // Use full-text search
    const results = mode === 'boolean'
      ? await this.repo.searchBoolean(query, limit)
      : await this.repo.searchByText(query, limit);
    
    // Apply additional filters if needed
    return this.applyFilters(results, filters);
  }
  
  async searchWithCache(query: string, options: any = {}) {
    const cacheKey = `search:${query}:${JSON.stringify(options)}`;
    return await cacheService.getOrSet(
      cacheKey,
      () => this.search(query, options),
      300 // 5 minutes TTL for search results
    );
  }
  
  private applyFilters(results: any[], filters: Record<string, any>) {
    // Apply additional filtering logic
    return results;
  }
}
```

### 15. Performance Monitoring Template
```typescript
// src/services/performance-monitor.service.ts
export class PerformanceMonitorService {
  async getSlowQueries(limit: number = 10) {
    const [rows] = await db.execute(`
      SELECT
        digest_text,
        count_star,
        avg_timer_wait / 1000000000 as avg_sec,
        max_timer_wait / 1000000000 as max_sec,
        sum_rows_examined,
        sum_rows_sent
      FROM performance_schema.events_statements_summary_by_digest
      ORDER BY avg_timer_wait DESC
      LIMIT ?
    `, [limit]);
    return rows;
  }
  
  async getIndexUsage(schema: string = 'job_board') {
    const [rows] = await db.execute(`
      SELECT
        object_schema,
        object_name,
        index_name,
        count_read,
        count_write,
        count_fetch
      FROM performance_schema.table_io_waits_summary_by_index_usage
      WHERE object_schema = ?
        AND count_read > 0
      ORDER BY count_read DESC
    `, [schema]);
    return rows;
  }
  
  async getUnusedIndexes(schema: string = 'job_board') {
    const [rows] = await db.execute(`
      SELECT
        object_schema,
        object_name,
        index_name
      FROM performance_schema.table_io_waits_summary_by_index_usage
      WHERE object_schema = ?
        AND index_name IS NOT NULL
        AND index_name != 'PRIMARY'
        AND count_star = 0
    `, [schema]);
    return rows;
  }
}
```

### 16. Backup Service Template
```typescript
// src/services/backup.service.ts
import { exec } from 'child_process';
import { promisify } from 'util';
import { createGzip } from 'zlib';
import { createReadStream, createWriteStream } from 'fs';
import { pipeline } from 'stream/promises';

const execAsync = promisify(exec);

export class BackupService {
  private backupDir = process.env.BACKUP_DIR || './backups';
  
  async createBackup(options: {
    compress?: boolean;
    schemaOnly?: boolean;
    description?: string;
  } = {}): Promise<string> {
    const { compress = true, schemaOnly = false, description = '' } = options;
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `backup-${timestamp}.sql${compress ? '.gz' : ''}`;
    const filepath = `${this.backupDir}/${filename}`;
    
    // Build mysqldump command
    let command = `mysqldump --host=${process.env.DB_HOST} `;
    command += `--user=${process.env.DB_USER} `;
    command += `--password=${process.env.DB_PASSWORD} `;
    command += `--single-transaction --quick --lock-tables=false `;
    
    if (schemaOnly) {
      command += `--no-data `;
    }
    
    command += `${process.env.DB_NAME}`;
    
    // Execute backup
    if (compress) {
      command += ` | gzip > ${filepath}`;
    } else {
      command += ` > ${filepath}`;
    }
    
    await execAsync(command);
    
    // Save metadata
    await this.saveBackupMetadata({
      filename,
      timestamp: new Date(),
      size: await this.getFileSize(filepath),
      compressed: compress,
      schemaOnly,
      description
    });
    
    return filename;
  }
  
  async restoreBackup(filename: string, targetDb?: string): Promise<void> {
    const filepath = `${this.backupDir}/${filename}`;
    const database = targetDb || process.env.DB_NAME;
    
    let command = `mysql --host=${process.env.DB_HOST} `;
    command += `--user=${process.env.DB_USER} `;
    command += `--password=${process.env.DB_PASSWORD} `;
    command += `${database} `;
    
    if (filename.endsWith('.gz')) {
      command = `gunzip < ${filepath} | ${command}`;
    } else {
      command += `< ${filepath}`;
    }
    
    await execAsync(command);
  }
  
  async verifyBackup(filename: string): Promise<boolean> {
    const filepath = `${this.backupDir}/${filename}`;
    
    try {
      // Check file exists and is readable
      const stats = await fs.stat(filepath);
      if (stats.size === 0) return false;
      
      // For compressed files, try to decompress first few bytes
      if (filename.endsWith('.gz')) {
        // Verify gzip integrity
        await execAsync(`gzip -t ${filepath}`);
      }
      
      return true;
    } catch (error) {
      return false;
    }
  }
  
  async cleanupOldBackups(retentionDays: number = 30): Promise<number> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - retentionDays);
    
    const backups = await this.listBackups();
    let deletedCount = 0;
    
    for (const backup of backups) {
      if (backup.timestamp < cutoffDate) {
        await fs.unlink(`${this.backupDir}/${backup.filename}`);
        deletedCount++;
      }
    }
    
    return deletedCount;
  }
  
  private async saveBackupMetadata(metadata: any): Promise<void> {
    // Save to database or file
  }
  
  private async getFileSize(filepath: string): Promise<number> {
    const stats = await fs.stat(filepath);
    return stats.size;
  }
  
  private async listBackups(): Promise<any[]> {
    // List all backups from metadata
    return [];
  }
}
```

### 17. Partition Maintenance Job Template
```typescript
// src/jobs/partition-maintenance.job.ts
export class PartitionMaintenanceJob {
  async run() {
    const tables = ['user_activity', 'search_history', 'job_views'];
    
    for (const table of tables) {
      await this.ensureFuturePartitions(table);
      await this.cleanupOldPartitions(table);
    }
  }
  
  private async ensureFuturePartitions(tableName: string) {
    const currentYear = new Date().getFullYear();
    const nextYear = currentYear + 1;
    
    // Check if partition for next year exists
    const [partitions] = await db.execute(`
      SELECT PARTITION_NAME
      FROM INFORMATION_SCHEMA.PARTITIONS
      WHERE TABLE_NAME = ?
        AND PARTITION_NAME = ?
    `, [tableName, `p${nextYear}`]);
    
    if (partitions.length === 0) {
      // Create partition for next year
      await db.execute(`
        ALTER TABLE ${tableName}
        ADD PARTITION (
          PARTITION p${nextYear} VALUES LESS THAN (${nextYear + 1})
        )
      `);
      console.log(`Created partition p${nextYear} for ${tableName}`);
    }
  }
  
  private async cleanupOldPartitions(tableName: string, keepYears: number = 2) {
    const cutoffYear = new Date().getFullYear() - keepYears;
    
    // Get old partitions
    const [partitions] = await db.execute(`
      SELECT PARTITION_NAME
      FROM INFORMATION_SCHEMA.PARTITIONS
      WHERE TABLE_NAME = ?
        AND PARTITION_NAME LIKE 'p%'
        AND PARTITION_NAME != 'p_future'
    `, [tableName]);
    
    for (const partition of partitions) {
      const year = parseInt(partition.PARTITION_NAME.substring(1));
      if (year < cutoffYear) {
        // Drop old partition (make sure to backup first!)
        await db.execute(`
          ALTER TABLE ${tableName}
          DROP PARTITION ${partition.PARTITION_NAME}
        `);
        console.log(`Dropped partition ${partition.PARTITION_NAME} from ${tableName}`);
      }
    }
  }
}
```

### 18. Security Audit Service Template
```typescript
// src/services/security-audit.service.ts
export class SecurityAuditService {
  async runAudit(): Promise<any> {
    const issues = [];
    
    // Check for anonymous users
    const anonymousUsers = await this.checkAnonymousUsers();
    if (anonymousUsers.length > 0) {
      issues.push({
        severity: 'critical',
        type: 'anonymous_users',
        message: 'Anonymous users found',
        count: anonymousUsers.length,
        recommendation: 'Remove anonymous users immediately'
      });
    }
    
    // Check for remote root access
    const remoteRoot = await this.checkRemoteRoot();
    if (remoteRoot) {
      issues.push({
        severity: 'high',
        type: 'remote_root',
        message: 'Root user can login remotely',
        recommendation: 'Disable remote root access'
      });
    }
    
    // Check password validation plugin
    const passwordValidation = await this.checkPasswordValidation();
    if (!passwordValidation) {
      issues.push({
        severity: 'medium',
        type: 'password_validation',
        message: 'Password validation plugin not installed',
        recommendation: 'Install validate_password plugin'
      });
    }
    
    return {
      timestamp: new Date(),
      issuesFound: issues.length,
      issues,
      status: issues.length === 0 ? 'passed' : 'failed'
    };
  }
  
  private async checkAnonymousUsers() {
    const [rows] = await db.execute(`
      SELECT user, host FROM mysql.user WHERE user = ''
    `);
    return rows;
  }
  
  private async checkRemoteRoot() {
    const [rows] = await db.execute(`
      SELECT user, host FROM mysql.user 
      WHERE user = 'root' AND host != 'localhost'
    `);
    return rows.length > 0;
  }
  
  private async checkPasswordValidation() {
    const [rows] = await db.execute(`
      SELECT * FROM information_schema.plugins 
      WHERE plugin_name = 'validate_password'
    `);
    return rows.length > 0;
  }
  
  async removeAnonymousUsers(): Promise<void> {
    await db.execute(`DELETE FROM mysql.user WHERE user = ''`);
    await db.execute(`FLUSH PRIVILEGES`);
  }
  
  async disableRemoteRoot(): Promise<void> {
    await db.execute(`
      UPDATE mysql.user 
      SET host = 'localhost' 
      WHERE user = 'root' AND host != 'localhost'
    `);
    await db.execute(`FLUSH PRIVILEGES`);
  }
}
```

---

## 📚 Related Documentation

- [[06_Plans/Optimization/MySQL Advanced Plan|MySQL Advanced Plan]] - Complete implementation plan
- [[05_Workflows/Backend/01_Core/MySQL-Monitoring-Maintenance|MySQL Monitoring]] - Operational procedures
- [[02_Architecture/Backend Skills Architecture Map|Backend Skills Map]] - Skills architecture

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
