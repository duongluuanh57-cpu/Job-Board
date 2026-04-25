/**
 * Redis Configuration
 * Manages Redis connection and provides client instance
 */

import { createClient, RedisClientType } from 'redis';
import { env } from './env.js';
import { logger } from '../utils/logger.js';

let redisClient: RedisClientType | null = null;
let isConnected = false;

/**
 * Get Redis client instance
 * Returns null if Redis is disabled or connection fails
 */
export function getRedisClient(): RedisClientType | null {
  if (!env.REDIS_ENABLED) {
    return null;
  }

  if (redisClient && isConnected) {
    return redisClient;
  }

  return null;
}

/**
 * Initialize Redis connection
 */
export async function connectRedis(): Promise<void> {
  if (!env.REDIS_ENABLED) {
    logger.info('Redis is disabled, skipping connection');
    return;
  }

  try {
    redisClient = createClient({
      socket: {
        host: env.REDIS_HOST,
        port: env.REDIS_PORT,
        reconnectStrategy: (retries) => {
          if (retries > 10) {
            return false; // Stop retrying after 10 attempts
          }
          return Math.min(retries * 100, 3000);
        }
      },
      password: env.REDIS_PASSWORD,
      database: env.REDIS_DB,
    });

    let lastErrorLog = 0;
    const LOG_COOLDOWN = 10000; // 10 seconds

    // Error handler
    redisClient.on('error', (error) => {
      isConnected = false;
      const now = Date.now();
      if (now - lastErrorLog > LOG_COOLDOWN) {
        logger.error('Redis client error:', error.message || error);
        lastErrorLog = now;
      }
    });

    // Connect handler
    redisClient.on('connect', () => {
      logger.info('Redis client connecting...');
    });

    // Ready handler
    redisClient.on('ready', () => {
      logger.info('✓ Redis connection successful');
      isConnected = true;
    });

    // Reconnecting handler
    redisClient.on('reconnecting', () => {
      logger.warn('Redis client reconnecting...');
      isConnected = false;
    });

    // End handler
    redisClient.on('end', () => {
      logger.info('Redis connection closed');
      isConnected = false;
    });

    await redisClient.connect();
  } catch (error) {
    logger.error('Failed to connect to Redis:', error);
    redisClient = null;
    isConnected = false;
    
    // Don't throw error - allow app to run without Redis
    logger.warn('Application will run without Redis caching');
  }
}

/**
 * Close Redis connection
 */
export async function disconnectRedis(): Promise<void> {
  if (redisClient && isConnected) {
    try {
      await redisClient.quit();
      logger.info('Redis connection closed successfully');
    } catch (error) {
      logger.error('Error closing Redis connection:', error);
      // Force disconnect
      await redisClient.disconnect();
    } finally {
      redisClient = null;
      isConnected = false;
    }
  }
}

/**
 * Check if Redis is available
 */
export function isRedisAvailable(): boolean {
  return env.REDIS_ENABLED && isConnected && redisClient !== null;
}

/**
 * Ping Redis to check connection
 */
export async function pingRedis(): Promise<boolean> {
  if (!isRedisAvailable()) {
    return false;
  }

  try {
    const result = await redisClient!.ping();
    return result === 'PONG';
  } catch (error) {
    logger.error('Redis ping failed:', error);
    return false;
  }
}
