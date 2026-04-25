/**
 * Cleanup Script for Expired Tokens and Blocked IPs
 * Run this as a cron job (e.g., daily at 2 AM)
 * 
 * Usage:
 *   npm run cleanup
 *   or
 *   node --loader ts-node/esm src/scripts/cleanup-tokens.ts
 */

import { UserRepository } from '../repositories/user.repository.js';
import { BlockedIpRepository } from '../repositories/blocked-ip.repository.js';
import { logger } from '../utils/logger.js';
import { closePool } from '../config/database.js';

async function cleanup(): Promise<void> {
  try {
    logger.info('Starting cleanup job...');

    const userRepo = new UserRepository();
    const blockedIpRepo = new BlockedIpRepository();

    // Cleanup expired refresh tokens
    logger.info('Cleaning up expired refresh tokens...');
    const tokensDeleted = await userRepo.cleanupExpiredTokens();
    logger.info(`Deleted ${tokensDeleted} expired refresh tokens`);

    // Cleanup expired IP blocks
    logger.info('Cleaning up expired IP blocks...');
    const blocksDeleted = await blockedIpRepo.cleanupExpired();
    logger.info(`Deleted ${blocksDeleted} expired IP blocks`);

    logger.info('Cleanup job completed successfully');
  } catch (error) {
    logger.error('Cleanup job failed:', error);
    throw error;
  } finally {
    await closePool();
  }
}

// Run cleanup
cleanup()
  .then(() => {
    process.exit(0);
  })
  .catch((error) => {
    logger.error('Fatal error in cleanup job:', error);
    process.exit(1);
  });
