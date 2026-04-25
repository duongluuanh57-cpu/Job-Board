import { FastifyReply } from 'fastify';
import { cacheService } from '../services/cache.service.js';
import { logger } from '../utils/logger.js';
import { ExtendedRequest } from '../types/fastify.js';

interface CacheOptions {
  ttl?: number;
  keyGenerator?: (req: ExtendedRequest) => string;
}

/**
 * Cache Middleware
 * Provides automatic response caching for GET requests
 */
export function cacheMiddleware(options: CacheOptions = {}) {
  const { ttl = 300, keyGenerator } = options;

  return async (req: ExtendedRequest, reply: FastifyReply) => {
    // Only cache GET requests
    if (req.method !== 'GET') {
      return;
    }

    // Generate cache key
    const cacheKey = keyGenerator 
      ? keyGenerator(req) 
      : `cache:${req.url}`;

    try {
      // Try to get from cache
      const cached = await cacheService.get(cacheKey, req);
      if (cached) {
        reply.header('X-Cache', 'HIT');
        return reply.send(cached);
      }

      // Mark as cache miss
      reply.header('X-Cache', 'MISS');

      // Intercept response to cache it
      const originalSend = reply.send.bind(reply);
      
      // @ts-ignore - Intercepting send for caching
      reply.send = function(payload: unknown) {
        // Cache successful responses only
        if (reply.statusCode >= 200 && reply.statusCode < 300) {
          cacheService.set(cacheKey, payload, ttl, req).catch((err: unknown) => {
            logger.error('Cache set error', err);
          });
        }
        return originalSend(payload);
      };
    } catch (error) {
      logger.error('Cache middleware error', error);
      // Continue without caching on error
    }
  };
}
