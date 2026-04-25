/**
 * Health Check Routes
 * Provides system health and metrics endpoints
 */

import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { getPoolMetrics } from '../config/database.js';
import { poolMonitor } from '../utils/pool-monitor.js';

export default async function healthRoutes(app: FastifyInstance) {
  /**
   * GET /api/v1/health
   * Basic health check
   */
  app.get('/health', async (_request: FastifyRequest, reply: FastifyReply) => {
    return reply.send({
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      memory: {
        used: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
        total: Math.round(process.memoryUsage().heapTotal / 1024 / 1024),
        rss: Math.round(process.memoryUsage().rss / 1024 / 1024),
      },
    });
  });

  /**
   * GET /api/v1/health/pool
   * Database connection pool metrics
   */
  app.get('/health/pool', async (_request: FastifyRequest, reply: FastifyReply) => {
    const metrics = await getPoolMetrics();
    
    return reply.send({
      status: 'ok',
      timestamp: new Date().toISOString(),
      pools: {
        writer: {
          current: metrics.writer,
          average: metrics.writerAverage,
          estimatedMemoryMB: Math.round(metrics.writerMemory / 1024 / 1024),
          healthy: poolMonitor.isPoolHealthy('writer'),
        },
        readers: metrics.readers.map((reader: any, index: number) => ({
          index,
          current: reader,
          healthy: poolMonitor.isPoolHealthy(`reader-${index}`),
        })),
      },
    });
  });

  /**
   * GET /api/v1/health/pool/history
   * Pool metrics history
   */
  app.get('/health/pool/history', async (request: FastifyRequest, reply: FastifyReply) => {
    const { limit = 20 } = request.query as { limit?: number };
    
    return reply.send({
      status: 'ok',
      timestamp: new Date().toISOString(),
      history: {
        writer: poolMonitor.getMetricsHistory('writer', limit),
      },
    });
  });
}
