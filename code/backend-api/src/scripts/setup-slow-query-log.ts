/**
 * Setup Slow Query Log - Phase 1, Task 1.1
 *
 * Enables MySQL slow query log and verifies configuration.
 * Run once against the target DB instance:
 *   npx tsx src/scripts/setup-slow-query-log.ts
 *
 * NOTE: Requires SUPER or SYSTEM_VARIABLES_ADMIN privilege.
 */

import type { RowDataPacket } from 'mysql2/promise';
import { getWriter, closePool } from '../config/database.js';
import { logger } from '../utils/logger.js';

async function setupSlowQueryLog(): Promise<void> {
  const pool = getWriter();

  try {
    logger.info('Setting up MySQL slow query log...');

    // Enable slow query log
    await pool.execute(`SET GLOBAL slow_query_log = 'ON'`);
    await pool.execute(`SET GLOBAL long_query_time = 1`);          // Log queries > 1s
    await pool.execute(`SET GLOBAL log_queries_not_using_indexes = 'ON'`);
    await pool.execute(`SET GLOBAL min_examined_row_limit = 100`); // Skip trivial queries

    logger.info('Slow query log enabled.');

    // Verify configuration
    const [slowLog] = await pool.execute<RowDataPacket[]>(`SHOW VARIABLES LIKE 'slow_query%'`);
    const [longTime] = await pool.execute<RowDataPacket[]>(`SHOW VARIABLES LIKE 'long_query_time'`);
    const [noIndex] = await pool.execute<RowDataPacket[]>(`SHOW VARIABLES LIKE 'log_queries_not_using_indexes'`);

    logger.info('Current slow query log configuration:', {
      slow_query_log: slowLog,
      long_query_time: longTime,
      log_queries_not_using_indexes: noIndex,
    });

    // Check performance_schema is enabled (needed for query monitoring)
    const [perfSchema] = await pool.execute<RowDataPacket[]>(`SHOW VARIABLES LIKE 'performance_schema'`);
    const perfEnabled = perfSchema[0]?.Value === 'ON';

    if (!perfEnabled) {
      logger.warn(
        'performance_schema is OFF. Enable it in my.cnf for full query monitoring:\n' +
        '  [mysqld]\n  performance_schema = ON'
      );
    } else {
      logger.info('performance_schema is ON — query monitoring available.');
    }

    logger.info('✓ Slow query log setup complete.');
  } catch (error: unknown) {
    if (error && typeof error === 'object' && 'code' in error) {
      const sqlError = error as { code: string };
      if (sqlError.code === 'ER_SPECIFIC_ACCESS_DENIED_ERROR' || sqlError.code === 'ER_ACCESS_DENIED_ERROR') {
        logger.warn(
          'Insufficient privileges to set GLOBAL variables.\n' +
          'Grant SYSTEM_VARIABLES_ADMIN or run as root:\n' +
          '  GRANT SYSTEM_VARIABLES_ADMIN ON *.* TO \'your_user\'@\'%\';'
        );
      } else {
        logger.error('Failed to setup slow query log', error);
      }
    } else {
      logger.error('Failed to setup slow query log', error);
    }
  } finally {
    await closePool();
  }
}

setupSlowQueryLog();
