/**
 * Analytics Service Module
 * Handles search and analytics
 */

import { FastifyInstance } from 'fastify';
import { serviceRegistry } from '../services/service-registry.js';
import { logger } from '../utils/logger.js';

import { isFirstWorker } from '../utils/cluster-helper.js';

export async function registerAnalyticsService(app: FastifyInstance): Promise<void> {
  // Register service in registry
  serviceRegistry.register({
    name: 'analytics-service',
    version: '1.0.0',
    status: 'starting',
    metadata: {
      description: 'Search and analytics service',
      endpoints: ['/search', '/analytics'],
      features: ['full-text-search', 'performance-tracking'],
    },
  });

  // Register routes
  const { searchRoutes } = await import('../routes/search.js');
  await app.register(searchRoutes, { prefix: '/search' });
  
  const { analyticsRoutes } = await import('../routes/analytics.js');
  await app.register(analyticsRoutes, { prefix: '/analytics' });

  // Mark service as healthy
  serviceRegistry.updateStatus('analytics-service', 'healthy');
  if (isFirstWorker()) {
    logger.info('Analytics Service registered and healthy');
  }
}

export async function shutdownAnalyticsService(): Promise<void> {
  serviceRegistry.updateStatus('analytics-service', 'stopping');
  // Cleanup logic here
  serviceRegistry.unregister('analytics-service');
  if (isFirstWorker()) {
    logger.info('Analytics Service shutdown complete');
  }
}
