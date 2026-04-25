import { getWriter } from '../config/database.js';
import { logger } from '../utils/logger.js';

export interface SlowQueryInfo {
  digestText: string;
  countStar: number;
  avgSec: number;
  maxSec: number;
  sumRowsExamined: number;
  sumRowsSent: number;
}

export interface TableIOInfo {
  objectSchema: string;
  objectName: string;
  countRead: number;
  countWrite: number;
  countFetch: number;
}

export interface IndexUsageInfo {
  tableName: string;
  indexName: string;
  countRead: number;
  countWrite: number;
  countFetch: number;
}

export class PerformanceMonitorService {
  /**
   * Find slow queries from performance schema
   */
  async getSlowQueries(limit: number = 10): Promise<SlowQueryInfo[]> {
    try {
      const pool = getWriter();
      const [rows] = await pool.execute(`
        SELECT
          digest_text as digestText,
          count_star as countStar,
          avg_timer_wait / 1000000000 as avgSec,
          max_timer_wait / 1000000000 as maxSec,
          sum_rows_examined as sumRowsExamined,
          sum_rows_sent as sumRowsSent
        FROM performance_schema.events_statements_summary_by_digest
        WHERE digest_text IS NOT NULL
        ORDER BY avg_timer_wait DESC
        LIMIT ?
      `, [limit]);

      return rows as SlowQueryInfo[];
    } catch (error) {
      logger.error('Failed to get slow queries', { error });
      return [];
    }
  }

  /**
   * Monitor table I/O operations
   */
  async getTableIOStats(limit: number = 20): Promise<TableIOInfo[]> {
    try {
      const pool = getWriter();
      const [rows] = await pool.execute(`
        SELECT
          object_schema as objectSchema,
          object_name as objectName,
          count_read as countRead,
          count_write as countWrite,
          count_fetch as countFetch
        FROM performance_schema.table_io_waits_summary_by_table
        WHERE object_schema NOT IN ('mysql', 'performance_schema', 'information_schema', 'sys')
          AND count_read > 0
        ORDER BY count_read DESC
        LIMIT ?
      `, [limit]);

      return rows as TableIOInfo[];
    } catch (error) {
      logger.error('Failed to get table I/O stats', { error });
      return [];
    }
  }

  /**
   * Monitor index usage
   */
  async getIndexUsage(limit: number = 20): Promise<IndexUsageInfo[]> {
    try {
      const pool = getWriter();
      const [rows] = await pool.execute(`
        SELECT
          object_name as tableName,
          index_name as indexName,
          count_read as countRead,
          count_write as countWrite,
          count_fetch as countFetch
        FROM performance_schema.table_io_waits_summary_by_index_usage
        WHERE object_schema = DATABASE()
          AND count_read > 0
        ORDER BY count_read DESC
        LIMIT ?
      `, [limit]);

      return rows as IndexUsageInfo[];
    } catch (error) {
      logger.error('Failed to get index usage', { error });
      return [];
    }
  }

  /**
   * Find unused indexes
   */
  async getUnusedIndexes(): Promise<IndexUsageInfo[]> {
    try {
      const pool = getWriter();
      const [rows] = await pool.execute(`
        SELECT
          object_name as tableName,
          index_name as indexName,
          count_read as countRead,
          count_write as countWrite,
          count_fetch as countFetch
        FROM performance_schema.table_io_waits_summary_by_index_usage
        WHERE object_schema = DATABASE()
          AND index_name IS NOT NULL
          AND index_name != 'PRIMARY'
          AND count_read = 0
          AND count_write = 0
          AND count_fetch = 0
      `);

      return rows as IndexUsageInfo[];
    } catch (error) {
      logger.error('Failed to get unused indexes', { error });
      return [];
    }
  }

  /**
   * Get comprehensive performance report
   */
  async getPerformanceReport(): Promise<{
    slowQueries: SlowQueryInfo[];
    tableIO: TableIOInfo[];
    indexUsage: IndexUsageInfo[];
    unusedIndexes: IndexUsageInfo[];
  }> {
    const [slowQueries, tableIO, indexUsage, unusedIndexes] = await Promise.all([
      this.getSlowQueries(10),
      this.getTableIOStats(20),
      this.getIndexUsage(20),
      this.getUnusedIndexes(),
    ]);

    return {
      slowQueries,
      tableIO,
      indexUsage,
      unusedIndexes,
    };
  }

  /**
   * Reset performance schema statistics
   */
  async resetStatistics(): Promise<void> {
    try {
      const pool = getWriter();
      await pool.execute('CALL sys.ps_truncate_all_tables(FALSE)');
      logger.info('Performance schema statistics reset');
    } catch (error) {
      logger.error('Failed to reset performance schema statistics', { error });
      throw error;
    }
  }

  /**
   * Enable performance schema if not enabled
   */
  async ensurePerformanceSchemaEnabled(): Promise<boolean> {
    try {
      const pool = getWriter();
      const [rows] = await pool.execute(`
        SHOW VARIABLES LIKE 'performance_schema'
      `) as any[];

      const isEnabled = rows[0]?.Value === 'ON';
      
      if (!isEnabled) {
        logger.warn('Performance Schema is not enabled. Please enable it in MySQL configuration.');
        return false;
      }

      return true;
    } catch (error) {
      logger.error('Failed to check performance schema status', { error });
      return false;
    }
  }
}

export const performanceMonitorService = new PerformanceMonitorService();
