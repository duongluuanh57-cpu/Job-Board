import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import Fastify from 'fastify';
import timingPlugin from '../../src/middleware/timing.middleware.js';
import { trackDatabaseQuery } from '../../src/utils/metrics-helpers.js';
import { cacheService } from '../../src/services/cache.service.js';

describe('Latency Optimization Integration Tests', () => {
  let app: any;

  beforeEach(async () => {
    app = Fastify();
    
    // Register Timing Plugin
    await app.register(timingPlugin);

    // Mock Routes
    app.get('/test-latency', async (request: any) => {
      await cacheService.get('test-key', request);
      await trackDatabaseQuery('SELECT', 'users', async () => {
        await new Promise(resolve => setTimeout(resolve, 50));
        return { id: 1 };
      }, request);
      return { success: true };
    });

    app.get('/test-multi-db', async (request: any) => {
      await trackDatabaseQuery('SELECT', 'users', async () => {
        await new Promise(resolve => setTimeout(resolve, 20));
      }, request);
      await trackDatabaseQuery('SELECT', 'jobs', async () => {
        await new Promise(resolve => setTimeout(resolve, 30));
      }, request);
      return { success: true };
    });

    app.get('/test-error', async (request: any) => {
      try {
        await trackDatabaseQuery('SELECT', 'users', async () => {
          await new Promise(resolve => setTimeout(resolve, 30));
          throw new Error('Database connection failed');
        }, request);
      } catch (err) {
        // Fastify will catch and return 500
        throw err;
      }
      return { success: true };
    });

    await app.ready();
  });

  afterEach(async () => {
    await app.close();
  });

  it('should include latency headers in the response', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/test-latency'
    });

    expect(response.statusCode).toBe(200);
    expect(response.headers['x-response-time']).toBeDefined();
    expect(response.headers['x-trace-id']).toBeDefined();
    expect(response.headers['server-timing']).toContain('db;dur=');
    expect(response.headers['server-timing']).toContain('cache;dur=');
  });

  it('should correctly handle multiple DB queries', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/test-multi-db'
    });

    const serverTiming = response.headers['server-timing'] as string;
    const dbPart = serverTiming.split(',').find(p => p.trim().startsWith('db;'));
    const dbDuration = parseFloat(dbPart!.split('=')[1]);
    expect(dbDuration).toBeGreaterThanOrEqual(50);
  });

  it('should still include latency headers when an error occurs', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/test-error'
    });

    expect(response.statusCode).toBe(500);
    expect(response.headers['x-response-time']).toBeDefined();
    expect(response.headers['x-trace-id']).toBeDefined();
    const serverTiming = response.headers['server-timing'] as string;
    expect(serverTiming).toContain('db;dur=');
    expect(serverTiming).toContain('total;dur=');

    const dbPart = serverTiming.split(',').find(p => p.trim().startsWith('db;'));
    const dbDuration = parseFloat(dbPart!.split('=')[1]);
    expect(dbDuration).toBeGreaterThanOrEqual(20); // timing-sensitive: allow ±10ms variance
  });
});
