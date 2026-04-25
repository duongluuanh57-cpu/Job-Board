/**
 * Index Maintenance Job - Phase 2, Task 2.3
 *
 * Automated index maintenance:
 * - Update index statistics (ANALYZE TABLE)
 * - Check index health (cardinality)
 * - Monitor index usage
 * - Alert on index issues
 *
 * Runs weekly via cron: Every Sunday at 2 AM
 */

import type { RowDataPacket } from 'mysql2/promise';
import cron from 'node-cron';
import { getWriter, closePool } from '../config/database.js';
import { logger } from '../utils/logger.js';

interface TableInfo extends RowDataPacket {
  table_name: string;
  table_rows: number;
  data_length: number;
  index_length: number;
}

interface IndexHealth extends RowDataPacket {
  table_name: string;
  index_name: string;
  column_name: string;
  cardinality: number;
  table_rows: number;
  selectivity: number;
}

interface IndexUsage extends RowDataPacket {
  table_name: string;
  index_name: string;
  count_read: number;
  count_write: number;
  count_fetch: number;
  count_insert: number;
  count_update: number;
  count_delete: number;
}

export class IndexMaintenanceJob {
  private task?: ReturnType<typeof cron.schedule>;

  /**
   * Start automated index maintenance
   */
  start(): void {
    // Run every Sunday at 2 AM
    this.task = cron.schedule('0 2 * * 0', async () => {
      logger.info('Starting scheduled index maintenance');
      await this.runMaintenance();
    });

    logger.info('Index maintenance job scheduled: Every Sunday at 2:00 AM');
  }

  /**
   * Stop automated index maintenance
   */
  stop(): void {
    if (this.task) {
      this.task.stop();
    }
    logger.info('Index maintenance job stopped');
  }

  /**
   * Update index statistics for all tables
   */
  async analyzeIndexUsage(): Promise<void> {
    const pool = getWriter();

    try {
      logger.info('Starting index statistics update...');

      // Get all tables in current database
      const [tables] = await pool.execute<TableInfo[]>(`
        SELECT 
          table_name,
          table_rows,
          data_length,
          index_length
        FROM information_schema.tables
        WHERE table_schema = DATABASE()
          AND table_type = 'BASE TABLE'
        ORDER BY table_rows DESC
      `);

      logger.info(`Found ${tables.length} tables to analyze`);

      // Analyze each table
      for (const table of tables) {
        const startTime = Date.now();
        
        try {
          await pool.execute(`ANALYZE TABLE ${table.table_name}`);
          const duration = Date.now() - startTime;

          logger.info(`Analyzed table: ${table.table_name}`, {
            rows: table.table_rows,
            dataSize: `${(table.data_length / 1024 / 1024).toFixed(2)} MB`,
            indexSize: `${(table.index_length / 1024 / 1024).toFixed(2)} MB`,
            duration: `${duration}ms`,
          });
        } catch (error) {
          logger.error(`Failed to analyze table: ${table.table_name}`, error);
        }
      }

      logger.info('✓ Index statistics updated successfully');
    } catch (error) {
      logger.error('Failed to update index statistics', error);
      throw error;
    }
  }

  /**
   * Check index health and cardinality
   */
  async checkIndexHealth(): Promise<void> {
    const pool = getWriter();

    try {
      logger.info('Checking index health...');

      // Check for low cardinality indexes
      const [lowCardinalityIndexes] = await pool.execute<IndexHealth[]>(`
        SELECT
          s.table_name,
          s.index_name,
          s.column_name,
          s.cardinality,
          t.table_rows,
          ROUND((s.cardinality / NULLIF(t.table_rows, 0)) * 100, 2) as selectivity
        FROM information_schema.statistics s
        JOIN information_schema.tables t 
          ON s.table_schema = t.table_schema 
          AND s.table_name = t.table_name
        WHERE s.table_schema = DATABASE()
          AND s.index_name != 'PRIMARY'
          AND s.seq_in_index = 1
          AND t.table_rows > 100
          AND s.cardinality < (t.table_rows * 0.1)
        ORDER BY selectivity ASC
      `);

      if (lowCardinalityIndexes.length > 0) {
        logger.warn('Low cardinality indexes detected', {
          count: lowCardinalityIndexes.length,
          indexes: lowCardinalityIndexes.map(i => ({
            table: i.table_name,
            index: i.index_name,
            column: i.column_name,
            selectivity: `${i.selectivity}%`,
            recommendation: 'Consider reviewing this index - low selectivity may indicate poor query optimization',
          })),
        });
      } else {
        logger.info('✓ All indexes have good cardinality');
      }

      // Check for NULL cardinality (needs ANALYZE)
      const [nullCardinalityIndexes] = await pool.execute<IndexHealth[]>(`
        SELECT
          s.table_name,
          s.index_name,
          s.column_name,
          s.cardinality,
          t.table_rows
        FROM information_schema.statistics s
        JOIN information_schema.tables t 
          ON s.table_schema = t.table_schema 
          AND s.table_name = t.table_name
        WHERE s.table_schema = DATABASE()
          AND s.index_name != 'PRIMARY'
          AND s.cardinality IS NULL
          AND t.table_rows > 0
      `);

      if (nullCardinalityIndexes.length > 0) {
        logger.warn('Indexes with NULL cardinality detected', {
          count: nullCardinalityIndexes.length,
          indexes: nullCardinalityIndexes.map(i => ({
            table: i.table_name,
            index: i.index_name,
            column: i.column_name,
            recommendation: 'Run ANALYZE TABLE to update statistics',
          })),
        });
      }
    } catch (error) {
      logger.error('Failed to check index health', error);
      throw error;
    }
  }

  /**
   * Monitor index usage from Performance Schema
   */
  async monitorIndexUsage(): Promise<void> {
    const pool = getWriter();

    try {
      logger.info('Monitoring index usage...');

      // Check if Performance Schema is enabled
      const [perfSchema] = await pool.execute<RowDataPacket[]>(
        `SHOW VARIABLES LIKE 'performance_schema'`
      );

      if (!perfSchema[0] || perfSchema[0].Value !== 'ON') {
        logger.warn('Performance Schema is not enabled. Skipping index usage monitoring.');
        return;
      }

      // Get index usage statistics
      const [indexUsage] = await pool.execute<IndexUsage[]>(`
        SELECT
          object_name as table_name,
          index_name,
          count_read,
          count_write,
          count_fetch,
          count_insert,
          count_update,
          count_delete
        FROM performance_schema.table_io_waits_summary_by_index_usage
        WHERE object_schema = DATABASE()
          AND index_name IS NOT NULL
          AND index_name != 'PRIMARY'
        ORDER BY count_read DESC
        LIMIT 20
      `);

      if (indexUsage.length > 0) {
        logger.info('Top 20 most used indexes:', {
          indexes: indexUsage.map(i => ({
            table: i.table_name,
            index: i.index_name,
            reads: i.count_read,
            writes: i.count_write,
            fetches: i.count_fetch,
          })),
        });
      }

      // Find unused indexes
      const [unusedIndexes] = await pool.execute<IndexUsage[]>(`
        SELECT
          s.table_name,
          s.index_name,
          COALESCE(i.count_read, 0) as count_read,
          COALESCE(i.count_write, 0) as count_write
        FROM information_schema.statistics s
        LEFT JOIN performance_schema.table_io_waits_summary_by_index_usage i
          ON i.object_schema = s.table_schema
          AND i.object_name = s.table_name
          AND i.index_name = s.index_name
        WHERE s.table_schema = DATABASE()
          AND s.index_name != 'PRIMARY'
          AND (i.count_read IS NULL OR i.count_read = 0)
          AND (i.count_write IS NULL OR i.count_write = 0)
        GROUP BY s.table_name, s.index_name
      `);

      if (unusedIndexes.length > 0) {
        logger.warn('Unused indexes detected', {
          count: unusedIndexes.length,
          indexes: unusedIndexes.map(i => ({
            table: i.table_name,
            index: i.index_name,
            recommendation: 'Consider dropping this index if it is not needed',
          })),
        });
      } else {
        logger.info('✓ All indexes are being used');
      }
    } catch (error) {
      logger.error('Failed to monitor index usage', error);
      throw error;
    }
  }

  /**
   * Run all maintenance tasks
   */
  async runMaintenance(): Promise<void> {
    const startTime = Date.now();

    try {
      logger.info('=== Starting Index Maintenance Job ===');

      await this.analyzeIndexUsage();
      await this.checkIndexHealth();
      await this.monitorIndexUsage();

      const duration = Date.now() - startTime;
      logger.info('=== Index Maintenance Job Completed ===', {
        duration: `${(duration / 1000).toFixed(2)}s`,
      });
    } catch (error) {
      logger.error('Index maintenance job failed', error);
      throw error;
    }
  }
}

export const indexMaintenanceJob = new IndexMaintenanceJob();

// Run immediately if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  const maintenance = new IndexMaintenanceJob();
  maintenance
    .runMaintenance()
    .then(() => {
      logger.info('Index maintenance completed successfully');
      process.exit(0);
    })
    .catch((error) => {
      logger.error('Index maintenance failed', error);
      process.exit(1);
    });
}
