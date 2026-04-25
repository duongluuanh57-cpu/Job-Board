import { readdir, readFile } from 'fs/promises';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { getPool, closePool } from '../config/database.js';
import { logger } from '../utils/logger.js';
import type { RowDataPacket } from 'mysql2/promise';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const MIGRATIONS_DIR = join(__dirname, '../../migrations');

interface SchemaVersion extends RowDataPacket {
  version: string;
  description: string;
  applied_at: Date;
}

async function getAppliedMigrations(): Promise<Set<string>> {
  const pool = getPool();
  try {
    const [rows] = await pool.execute<SchemaVersion[]>(
      'SELECT version FROM schema_versions ORDER BY version ASC'
    );
    return new Set(rows.map(row => row.version));
  } catch (error: any) {
    if (error.code === 'ER_NO_SUCH_TABLE') return new Set();
    throw error;
  }
}

async function getMigrationFiles(): Promise<string[]> {
  const files = await readdir(MIGRATIONS_DIR);
  return files.filter(file => file.endsWith('.sql') && /^\d{3}_/.test(file)).sort();
}

function extractVersion(filename: string): string {
  const match = filename.match(/^(\d{3})_/);
  return match ? match[1] : '';
}

async function applyMigration(filename: string): Promise<void> {
  const pool = getPool();
  const filePath = join(MIGRATIONS_DIR, filename);
  let sql = await readFile(filePath, 'utf-8');
  
  logger.info(`Applying migration: ${filename}`);
  
  // Clean comments and split statements
  sql = sql.replace(/\/\*[\s\S]*?\*\/|([^:]|^)--.*$/gm, '$1');
  const statements = sql.split(';').map(s => s.trim()).filter(s => s.length > 0);
  
  for (const statement of statements) {
    try {
      await pool.query(statement);
    } catch (error: any) {
      // List of errors to ignore (idempotency)
      const skipErrors = [
        'ER_TABLE_EXISTS_ERROR', 
        'ER_DUP_ENTRY', 
        'ER_DUP_KEYNAME', 
        'ER_CANT_DROP_FIELD_OR_KEY',
        'ER_DUP_FIELDNAME'
      ];
      
      if (error && typeof error === 'object' && 'code' in error && skipErrors.includes(error.code)) {
        logger.warn(`  [Skip] ${error.code} in ${filename}`);
        continue;
      }
      
      logger.error(`Error in ${filename}: ${error.message}`);
      throw error;
    }
  }
  logger.info(`✓ Migration ${filename} applied successfully`);
}

async function migrateUp(): Promise<void> {
  try {
    const appliedMigrations = await getAppliedMigrations();
    const migrationFiles = await getMigrationFiles();
    const pendingMigrations = migrationFiles.filter(file => !appliedMigrations.has(extractVersion(file)));
    
    if (pendingMigrations.length === 0) {
      logger.info('No pending migrations');
      return;
    }
    
    for (const migration of pendingMigrations) {
      await applyMigration(migration);
    }
    logger.info('All migrations processed');
  } catch (error) {
    logger.error('Migration process failed');
    process.exit(1);
  } finally {
    await closePool();
  }
}

migrateUp();
