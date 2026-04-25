/**
 * Index Audit Script - Phase 2, Task 2.1
 *
 * Analyzes database indexes to find:
 * - Tables without indexes
 * - Unused indexes
 * - Duplicate indexes
 * - Low cardinality indexes
 *
 * Run: npx tsx src/scripts/audit-indexes.ts
 */

import type { RowDataPacket } from 'mysql2/promise';
import { getReader, closePool } from '../config/database.js';
import { logger } from '../utils/logger.js';

interface TableWithoutIndex extends RowDataPacket {
  table_name: string;
  table_rows: number;
}

interface UnusedIndex extends RowDataPacket {
  table_name: string;
  index_name: string;
  column_name: string;
  non_unique: number;
}

interface DuplicateIndex extends RowDataPacket {
  table_name: string;
  index_names: string;
  columns: string;
  index_count: number;
}

interface LowCardinalityIndex extends RowDataPacket {
  table_name: string;
  index_name: string;
  column_name: string;
  cardinality: number;
  table_rows: number;
  selectivity: number;
}

interface IndexAuditResult {
  tablesWithoutIndexes: TableWithoutIndex[];
  unusedIndexes: UnusedIndex[];
  duplicateIndexes: DuplicateIndex[];
  lowCardinalityIndexes: LowCardinalityIndex[];
}

export async function auditIndexes(): Promise<IndexAuditResult> {
  const pool = getReader();

  try {
    logger.info('Starting index audit...');

    // 1. Find tables without indexes (excluding PRIMARY KEY)
    logger.info('Checking for tables without indexes...');
    const [tablesWithoutIndexes] = await pool.execute<TableWithoutIndex[]>(`
      SELECT 
        t.table_name,
        t.table_rows
      FROM information_schema.tables t
      WHERE t.table_schema = DATABASE()
        AND t.table_type = 'BASE TABLE'
        AND NOT EXISTS (
          SELECT 1 
          FROM information_schema.statistics s
          WHERE s.table_schema = t.table_schema
            AND s.table_name = t.table_name
            AND s.index_name != 'PRIMARY'
        )
      ORDER BY t.table_rows DESC
    `);

    // 2. Find unused indexes (requires Performance Schema)
    logger.info('Checking for unused indexes...');
    const [unusedIndexes] = await pool.execute<UnusedIndex[]>(`
      SELECT
        s.table_name,
        s.index_name,
        GROUP_CONCAT(s.column_name ORDER BY s.seq_in_index) as column_name,
        s.non_unique
      FROM information_schema.statistics s
      LEFT JOIN performance_schema.table_io_waits_summary_by_index_usage i
        ON i.object_schema = s.table_schema
        AND i.object_name = s.table_name
        AND i.index_name = s.index_name
      WHERE s.table_schema = DATABASE()
        AND s.index_name != 'PRIMARY'
        AND (i.count_read IS NULL OR i.count_read = 0)
        AND (i.count_write IS NULL OR i.count_write = 0)
      GROUP BY s.table_name, s.index_name, s.non_unique
      ORDER BY s.table_name, s.index_name
    `);

    // 3. Find duplicate indexes (same columns, different names)
    logger.info('Checking for duplicate indexes...');
    const [duplicateIndexes] = await pool.execute<DuplicateIndex[]>(`
      SELECT
        table_name,
        GROUP_CONCAT(DISTINCT index_name ORDER BY index_name) as index_names,
        GROUP_CONCAT(column_name ORDER BY seq_in_index) as columns,
        COUNT(DISTINCT index_name) as index_count
      FROM information_schema.statistics
      WHERE table_schema = DATABASE()
        AND index_name != 'PRIMARY'
      GROUP BY table_name, GROUP_CONCAT(column_name ORDER BY seq_in_index)
      HAVING COUNT(DISTINCT index_name) > 1
      ORDER BY table_name
    `);

    // 4. Find low cardinality indexes (selectivity < 10%)
    logger.info('Checking for low cardinality indexes...');
    const [lowCardinalityIndexes] = await pool.execute<LowCardinalityIndex[]>(`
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
        AND s.seq_in_index = 1  -- Only check first column of composite indexes
        AND t.table_rows > 100  -- Skip small tables
        AND s.cardinality < (t.table_rows * 0.1)  -- Selectivity < 10%
      ORDER BY selectivity ASC, t.table_rows DESC
    `);

    // Log results
    logger.info('Index audit complete', {
      tablesWithoutIndexes: tablesWithoutIndexes.length,
      unusedIndexes: unusedIndexes.length,
      duplicateIndexes: duplicateIndexes.length,
      lowCardinalityIndexes: lowCardinalityIndexes.length,
    });

    // Detailed output
    if (tablesWithoutIndexes.length > 0) {
      logger.warn('Tables without indexes (excluding PRIMARY):', {
        count: tablesWithoutIndexes.length,
        tables: tablesWithoutIndexes.map(t => ({
          table: t.table_name,
          rows: t.table_rows,
        })),
      });
    }

    if (unusedIndexes.length > 0) {
      logger.warn('Unused indexes detected:', {
        count: unusedIndexes.length,
        indexes: unusedIndexes.map(i => ({
          table: i.table_name,
          index: i.index_name,
          columns: i.column_name,
          unique: i.non_unique === 0,
        })),
      });
    }

    if (duplicateIndexes.length > 0) {
      logger.warn('Duplicate indexes detected:', {
        count: duplicateIndexes.length,
        duplicates: duplicateIndexes.map(d => ({
          table: d.table_name,
          indexes: d.index_names,
          columns: d.columns,
          count: d.index_count,
        })),
      });
    }

    if (lowCardinalityIndexes.length > 0) {
      logger.warn('Low cardinality indexes detected:', {
        count: lowCardinalityIndexes.length,
        indexes: lowCardinalityIndexes.map(i => ({
          table: i.table_name,
          index: i.index_name,
          column: i.column_name,
          cardinality: i.cardinality,
          tableRows: i.table_rows,
          selectivity: `${i.selectivity}%`,
        })),
      });
    }

    if (
      tablesWithoutIndexes.length === 0 &&
      unusedIndexes.length === 0 &&
      duplicateIndexes.length === 0 &&
      lowCardinalityIndexes.length === 0
    ) {
      logger.info('✓ No index issues found. All indexes are optimal!');
    }

    return {
      tablesWithoutIndexes,
      unusedIndexes,
      duplicateIndexes,
      lowCardinalityIndexes,
    };
  } catch (error) {
    logger.error('Index audit failed', error);
    throw error;
  } finally {
    await closePool();
  }
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  auditIndexes()
    .then(() => {
      logger.info('Index audit completed successfully');
      process.exit(0);
    })
    .catch((error) => {
      logger.error('Index audit failed', error);
      process.exit(1);
    });
}
