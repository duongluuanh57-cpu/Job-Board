import Fastify, { FastifyInstance } from 'fastify';
import { registerSecurity } from '../../src/plugins/security.js';
import { registerPerformance } from '../../src/plugins/performance.js';
import { errorHandler } from '../../src/plugins/error-handler.js';
import metricsPlugin from '../../src/plugins/metrics.js';
import { jobRoutes } from '../../src/routes/jobs.js';
import { userRoutes } from '../../src/routes/users.js';
import { adminRoutes } from '../../src/routes/admin.js';
import { notificationRoutes } from '../../src/routes/notifications.js';
import healthRoutes from '../../src/routes/health.js';

export interface TestAppOptions {
  logger?: boolean;
  trustProxy?: boolean;
  disableAuth?: boolean;
  disableMetrics?: boolean;
}

export async function buildTestApp(options: TestAppOptions = {}): Promise<FastifyInstance> {
  const app = Fastify({
    logger: options.logger ?? false,
    trustProxy: options.trustProxy ?? true,
  });

  // Error handler must be set before plugins/routes
  app.setErrorHandler(errorHandler);

  // Register plugins in correct order
  await app.register((await import('../../src/plugins/decorators.js')).registerDecorators);

  if (!options.disableMetrics) {
    await app.register(metricsPlugin);
  }

  await registerSecurity(app);
  await registerPerformance(app);

  // Register routes with API prefix
  await app.register(async function (api) {
    await api.register(healthRoutes);
    await api.register(jobRoutes, { prefix: '/jobs' });
    await api.register(userRoutes, { prefix: '/users' });
    await api.register(adminRoutes, { prefix: '/admin' });
    await api.register(notificationRoutes, { prefix: '/notifications' });
  }, { prefix: '/api/v1' });

  return app;
}

export async function buildMinimalTestApp(): Promise<FastifyInstance> {
  const app = Fastify({
    logger: false,
    trustProxy: true,
  });

  // Only essential error handler for testing
  app.setErrorHandler(errorHandler);

  return app;
}

export async function buildAuthTestApp(): Promise<FastifyInstance> {
  const app = Fastify({
    logger: false,
    trustProxy: true,
  });

  app.setErrorHandler(errorHandler);
  await registerSecurity(app);

  // Register only user routes for auth testing
  await app.register(async function (api) {
    await api.register(userRoutes, { prefix: '/users' });
  }, { prefix: '/api/v1' });

  return app;
}
