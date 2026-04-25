#!/usr/bin/env tsx

/**
 * Seed script for companies and jobs
 * 
 * Usage:
 *   npm run seed:jobs
 * 
 * This script will:
 * 1. Insert 6 sample companies
 * 2. Insert 18 sample jobs with various types and statuses
 */

import type { RowDataPacket } from 'mysql2/promise';
import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { getPool } from '../config/database.js';
import { logger } from '../utils/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

async function seedJobs(): Promise<void> {
  const pool = getPool();
  
  try {
    logger.info('Starting jobs seed...');

    // Read seed SQL file
    const seedPath = join(__dirname, '../../seeds/002_seed_companies_and_jobs.sql');
    const seedSQL = readFileSync(seedPath, 'utf-8');

    // Remove comments
    const cleanSQL = seedSQL
      .split('\n')
      .filter(line => {
        const trimmed = line.trim();
        return trimmed.length > 0 && 
               !trimmed.startsWith('--') && 
               !trimmed.startsWith('/*');
      })
      .join('\n');

    // Split by INSERT statements
    const insertStatements = cleanSQL.match(/INSERT INTO[^;]+;/gi) || [];

    logger.info(`Found ${insertStatements.length} INSERT statements to execute`);

    // Execute each statement
    for (let i = 0; i < insertStatements.length; i++) {
      const statement = insertStatements[i];
      try {
        await pool.execute(statement);
        logger.info(`✓ Executed statement ${i + 1}/${insertStatements.length}`);
      } catch (error: unknown) {
        // Ignore duplicate entry errors (in case seed is run multiple times)
        if (error && typeof error === 'object' && 'code' in error && error.code === 'ER_DUP_ENTRY') {
          logger.warn(`⚠ Skipped duplicate entry (statement ${i + 1})`);
        } else {
          const message = error instanceof Error ? error.message : 'Unknown error';
          logger.error(`Error in statement ${i + 1}:`, message);
          throw error;
        }
      }
    }

    // Verify results
    const [companies] = await pool.execute<RowDataPacket[]>('SELECT COUNT(*) as count FROM companies WHERE deleted_at IS NULL');
    const [jobs] = await pool.execute<RowDataPacket[]>('SELECT COUNT(*) as count FROM jobs WHERE deleted_at IS NULL');
    
    const companyCount = companies[0].count as number;
    const jobCount = jobs[0].count as number;

    logger.info('✅ Seed completed successfully!');
    logger.info(`📊 Summary:`);
    logger.info(`   - Companies: ${companyCount}`);
    logger.info(`   - Jobs: ${jobCount}`);
    
    // Show job distribution by company
    const [distribution] = await pool.execute<RowDataPacket[]>(`
      SELECT 
        c.name as company_name,
        COUNT(j.id) as jobs_count
      FROM companies c
      LEFT JOIN jobs j ON c.id = j.company_id AND j.deleted_at IS NULL
      WHERE c.deleted_at IS NULL
      GROUP BY c.id, c.name
      ORDER BY jobs_count DESC
    `);
    
    logger.info('\n📈 Jobs by company:');
    distribution.forEach((row: RowDataPacket) => {
      logger.info(`   - ${row.company_name}: ${row.jobs_count} jobs`);
    });

    process.exit(0);
  } catch (error) {
    logger.error('❌ Seed failed:', error);
    process.exit(1);
  }
}

// Run seed
seedJobs();
