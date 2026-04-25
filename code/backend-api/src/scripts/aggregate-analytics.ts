/**
 * Aggregate Analytics Script
 * Run daily to aggregate analytics metrics
 * Usage: npm run aggregate:analytics
 */

import { analyticsService } from '../services/analytics.service.js';
import { logger } from '../utils/logger.js';
import { closePool } from '../config/database.js';
import { disconnectRedis } from '../config/redis.js';

async function main() {
  try {
    logger.info('Starting analytics aggregation...');

    // Get date from command line args or use yesterday
    const dateArg = process.argv[2];
    const targetDate = dateArg ? new Date(dateArg) : new Date(Date.now() - 24 * 60 * 60 * 1000);

    logger.info(`Aggregating analytics for date: ${targetDate.toISOString().split('T')[0]}`);

    await analyticsService.aggregateDailyMetrics(targetDate);

    logger.info('Analytics aggregation completed successfully');
    process.exit(0);
  } catch (error) {
    logger.error('Analytics aggregation failed', error);
    process.exit(1);
  } finally {
    await disconnectRedis();
    await closePool();
  }
}

main();
