import type { RowDataPacket } from 'mysql2/promise';
import { getPool, closePool } from '../config/database.js';
import { logger } from '../utils/logger.js';

export async function analyzePartitioning() {
  const pool = getPool();
  try {
    logger.info('Analyzing tables for partitioning candidates...');

    interface PartitionRow extends RowDataPacket {
        tableName: string;
        tableRows: number;
        dataMb: number;
        indexMb: number;
    }
    const [largeTables] = await pool.execute<PartitionRow[]>(`
      SELECT
          table_name as tableName,
          table_rows as tableRows,
          ROUND(data_length / 1024 / 1024, 2) as dataMb,
          ROUND(index_length / 1024 / 1024, 2) as indexMb
      FROM information_schema.tables
      WHERE table_schema = DATABASE()
      ORDER BY table_rows DESC
    `);

    const tables = largeTables;

    for (const table of tables) {
      interface ColumnRow extends RowDataPacket {
        columnName: string;
        dataType: string;
      }
      const [timeColumns] = await pool.execute<ColumnRow[]>(`
        SELECT column_name as columnName, data_type as dataType
        FROM information_schema.columns
        WHERE table_schema = DATABASE()
            AND table_name = ?
            AND data_type IN ('date', 'datetime', 'timestamp')
      `, [table.tableName]);

      const columns = timeColumns;

      if (columns.length > 0) {
        const recommendation = table.tableRows > 1000000 
          ? 'HIGHLY RECOMMENDED' 
          : (table.tableRows > 100000 ? 'RECOMMENDED' : 'POTENTIAL');

        logger.info(`Table: ${table.tableName}`, {
          rows: table.tableRows,
          size: `${table.dataMb} MB`,
          timeColumns: columns.map(c => c.columnName),
          recommendation
        });
      }
    }
  } catch (error) {
    logger.error('Error analyzing partitioning:', error);
  } finally {
    await closePool();
  }
}

// Run if called directly
analyzePartitioning();
