/**
 * API Gateway Routes
 * Central routing and service management
 */

import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { serviceRegistry } from '../services/service-registry.js';
import { circuitBreakerManager } from '../services/circuit-breaker.js';

export async function gatewayRoutes(app: FastifyInstance) {
  /**
   * GET /gateway/services
   * List all registered services
   */
  app.get('/services', async (_request: FastifyRequest, reply: FastifyReply) => {
    const services = serviceRegistry.getAllServices();
    
    return reply.send({
      data: services,
      meta: {
        total: services.length,
        healthy: services.filter(s => s.status === 'healthy').length,
      },
    });
  });

  /**
   * GET /gateway/services/:name
   * Get specific service info
   */
  app.get<{ Params: { name: string } }>(
    '/services/:name',
    async (request, reply) => {
      const service = serviceRegistry.getService(request.params.name);
      
      if (!service) {
        return reply.status(404).send({
          error: 'Not Found',
          message: `Service ${request.params.name} not found`,
        });
      }

      return reply.send({ data: service });
    }
  );

  /**
   * GET /gateway/health
   * Overall gateway health
   */
  app.get('/health', async (_request: FastifyRequest, reply: FastifyReply) => {
    const stats = serviceRegistry.getStats();
    const allHealthy = stats.unhealthy === 0 && stats.starting === 0;

    return reply.status(allHealthy ? 200 : 503).send({
      status: allHealthy ? 'healthy' : 'degraded',
      services: stats,
      timestamp: new Date().toISOString(),
    });
  });

  /**
   * GET /gateway/circuit-breakers
   * Get circuit breaker status
   */
  app.get('/circuit-breakers', async (_request: FastifyRequest, reply: FastifyReply) => {
    const stats = circuitBreakerManager.getAllStats();
    
    return reply.send({
      data: stats,
      meta: {
        total: Object.keys(stats).length,
        open: Object.values(stats).filter(s => s.state === 'OPEN').length,
        half_open: Object.values(stats).filter(s => s.state === 'HALF_OPEN').length,
        closed: Object.values(stats).filter(s => s.state === 'CLOSED').length,
      },
    });
  });

  /**
   * POST /gateway/circuit-breakers/:service/reset
   * Reset circuit breaker for a service
   */
  app.post<{ Params: { service: string } }>(
    '/circuit-breakers/:service/reset',
    async (request, reply) => {
      const breaker = circuitBreakerManager.getBreaker(request.params.service);
      breaker.reset();

      return reply.send({
        data: {
          service: request.params.service,
          message: 'Circuit breaker reset successfully',
        },
      });
    }
  );

  /**
   * POST /gateway/circuit-breakers/reset-all
   * Reset all circuit breakers
   */
  app.post('/circuit-breakers/reset-all', async (_request: FastifyRequest, reply: FastifyReply) => {
    circuitBreakerManager.resetAll();

    return reply.send({
      data: {
        message: 'All circuit breakers reset successfully',
      },
    });
  });

  /**
   * GET /gateway/stats
   * Gateway statistics
   */
  app.get('/stats', async (_request: FastifyRequest, reply: FastifyReply) => {
    const serviceStats = serviceRegistry.getStats();
    const circuitStats = circuitBreakerManager.getAllStats();

    return reply.send({
      data: {
        services: serviceStats,
        circuit_breakers: {
          total: Object.keys(circuitStats).length,
          by_state: {
            open: Object.values(circuitStats).filter(s => s.state === 'OPEN').length,
            half_open: Object.values(circuitStats).filter(s => s.state === 'HALF_OPEN').length,
            closed: Object.values(circuitStats).filter(s => s.state === 'CLOSED').length,
          },
        },
        timestamp: new Date().toISOString(),
      },
    });
  });
}
