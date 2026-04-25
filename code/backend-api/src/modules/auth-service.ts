/**
 * Auth Service Module
 * Handles authentication and user management
 */

import { FastifyInstance } from 'fastify';
import { serviceRegistry } from '../services/service-registry.js';
import { logger } from '../utils/logger.js';

import { isFirstWorker } from '../utils/cluster-helper.js';

export async function registerAuthService(app: FastifyInstance): Promise<void> {
  // ... (registration)
  serviceRegistry.register({
    name: 'auth-service',
    version: '1.0.0',
    status: 'starting',
    metadata: {
      description: 'Authentication and user management service',
      endpoints: ['/users', '/admin'],
    },
  });

  // ... (routes)
  const { userRoutes } = await import('../routes/users.js');
  await app.register(userRoutes, { prefix: '/users' });
  
  const { adminRoutes } = await import('../routes/admin.js');
  await app.register(adminRoutes, { prefix: '/admin' });

  // Mark service as healthy
  serviceRegistry.updateStatus('auth-service', 'healthy');
  if (isFirstWorker()) {
    logger.info('Auth Service registered and healthy');
  }
}

export async function shutdownAuthService(): Promise<void> {
  serviceRegistry.updateStatus('auth-service', 'stopping');
  // Cleanup logic here
  serviceRegistry.unregister('auth-service');
  if (isFirstWorker()) {
    logger.info('Auth Service shutdown complete');
  }
}
