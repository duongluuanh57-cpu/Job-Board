/**
 * Jobs Service Module
 * Handles job postings and applications
 */

import { FastifyInstance } from 'fastify';
import { serviceRegistry } from '../services/service-registry.js';
import { logger } from '../utils/logger.js';

import { isFirstWorker } from '../utils/cluster-helper.js';

export async function registerJobsService(app: FastifyInstance): Promise<void> {
  // ... (registration)
  serviceRegistry.register({
    name: 'jobs-service',
    version: '1.0.0',
    status: 'starting',
    metadata: {
      description: 'Job postings and applications service',
      endpoints: ['/jobs'],
    },
  });

  // ... (routes)
  const { jobRoutes } = await import('../routes/jobs.js');
  await app.register(jobRoutes, { prefix: '/jobs' });

  // Mark service as healthy
  serviceRegistry.updateStatus('jobs-service', 'healthy');
  if (isFirstWorker()) {
    logger.info('Jobs Service registered and healthy');
  }
}

export async function shutdownJobsService(): Promise<void> {
  serviceRegistry.updateStatus('jobs-service', 'stopping');
  // Cleanup logic here
  serviceRegistry.unregister('jobs-service');
  if (isFirstWorker()) {
    logger.info('Jobs Service shutdown complete');
  }
}
