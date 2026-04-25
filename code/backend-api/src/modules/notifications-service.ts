/**
 * Notifications Service Module
 * Handles real-time notifications and WebSocket
 */

import { FastifyInstance } from 'fastify';
import { serviceRegistry } from '../services/service-registry.js';
import { logger } from '../utils/logger.js';

import { isFirstWorker } from '../utils/cluster-helper.js';

export async function registerNotificationsService(app: FastifyInstance): Promise<void> {
  // Register service in registry
  serviceRegistry.register({
    name: 'notifications-service',
    version: '1.0.0',
    status: 'starting',
    metadata: {
      description: 'Real-time notifications and WebSocket service',
      endpoints: ['/notifications', '/demo'],
      features: ['websocket', 'real-time'],
    },
  });

  // Register routes
  const { notificationRoutes } = await import('../routes/notifications.js');
  await app.register(notificationRoutes, { prefix: '/notifications' });
  
  const { demoRoutes } = await import('../routes/demo.js');
  await app.register(demoRoutes, { prefix: '/demo' });

  // Mark service as healthy
  serviceRegistry.updateStatus('notifications-service', 'healthy');
  if (isFirstWorker()) {
    logger.info('Notifications Service registered and healthy');
  }
}

export async function shutdownNotificationsService(): Promise<void> {
  serviceRegistry.updateStatus('notifications-service', 'stopping');
  
  // Shutdown WebSocket manager
  const { wsManager } = await import('../services/websocket.manager.js');
  wsManager.shutdown();
  
  serviceRegistry.unregister('notifications-service');
  if (isFirstWorker()) {
    logger.info('Notifications Service shutdown complete');
  }
}
