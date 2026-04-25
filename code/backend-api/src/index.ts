import Fastify from 'fastify';
import cluster from 'node:cluster';
import os from 'node:os';
import { env } from './config/env.js';
import { testConnection, closePool } from './config/database.js';
import { connectRedis, disconnectRedis } from './config/redis.js';
import { logger } from './utils/logger.js';
import { errorHandler } from './plugins/error-handler.js';
import { registerSecurity } from './plugins/security.js';
import { registerPerformance } from './plugins/performance.js';
import { registerDecorators } from './plugins/decorators.js';
import { registerWebSocket } from './plugins/websocket.js';
import healthRoutes from './routes/health.js';
import { gatewayRoutes } from './routes/gateway.js';
import metricsPlugin from './plugins/metrics.js';
import timingMiddleware from './middleware/timing.middleware.js';
import queryMonitorMiddleware from './middleware/query-monitor.middleware.js';
import { serviceRegistry } from './services/service-registry.js';
import { setupHeapSnapshotListener } from './utils/profiler.js';

// Import service modules
import { registerAuthService, shutdownAuthService } from './modules/auth-service.js';
import { registerJobsService, shutdownJobsService } from './modules/jobs-service.js';
import { registerNotificationsService, shutdownNotificationsService } from './modules/notifications-service.js';
import { registerAnalyticsService, shutdownAnalyticsService } from './modules/analytics-service.js';
import { registerMonitoringService, shutdownMonitoringService } from './modules/monitoring-service.js';

/**
 * Start worker process (Fastify instance)
 */
async function startWorker(): Promise<void> {
  const app = Fastify({
    logger: false,
    trustProxy: true,
    requestIdLogLabel: 'reqId',
    disableRequestLogging: false,
    requestIdHeader: 'x-request-id',
  });

  // Error handler
  app.setErrorHandler(errorHandler);

  // Setup Heap Snapshot listener (Phase 3.1)
  setupHeapSnapshotListener();

  // Global Timing Plugin
  await app.register(timingMiddleware);

  // Query Monitor Plugin (N+1 detection, slow query logging — Phase 1)
  await app.register(queryMonitorMiddleware);

  // Decorators plugin
  await app.register(registerDecorators);

  // Security plugins
  await registerSecurity(app);

  // Performance plugins (Caching & Compression)
  await registerPerformance(app);

  // Metrics plugin
  await app.register(metricsPlugin);

  // WebSocket plugin
  await registerWebSocket(app);

  // Health routes
  await app.register(healthRoutes);

  // Gateway routes
  await app.register(gatewayRoutes, { prefix: '/gateway' });

  // Register all microservices
  await app.register(async (api) => {
    await registerAuthService(api);
    await registerJobsService(api);
    await registerNotificationsService(api);
    await registerAnalyticsService(api);
    await registerMonitoringService(api);
  }, { prefix: '/api/v1' });

  // Start service health checks (Only in one worker or shared logic)
  // In clustering, we might want only one worker to run cron/health checks
  // or use a distributed lock. For simplicity, we let them all run or check cluster.worker.id
  if (!cluster.worker || cluster.worker.id === 1) {
    serviceRegistry.startHealthChecks(30000);
    
    // Start Cache Warming (Only in first worker)
    const { cacheWarmingService } = await import('./services/cache-warming.service.js');
    cacheWarmingService.startSchedules();
    logger.info('Worker 1: Background tasks initialized');
  }

  // Graceful shutdown
  const signals = ['SIGINT', 'SIGTERM'];
  signals.forEach(signal => {
    process.on(signal, async () => {
      logger.info(`Worker ${cluster.worker?.id || 'single'} received ${signal}, closing...`);
      try {
        if (!cluster.worker || cluster.worker.id === 1) {
          serviceRegistry.stopHealthChecks();
        }
        
        await shutdownNotificationsService();
        await shutdownAnalyticsService();
        await shutdownJobsService();
        await shutdownAuthService();
        await shutdownMonitoringService();
        
        await disconnectRedis();
        await app.close();
        await closePool();
        
        logger.info(`Worker ${cluster.worker?.id || 'single'} closed successfully`);
        process.exit(0);
      } catch (error) {
        logger.error(`Worker ${cluster.worker?.id || 'single'} error during shutdown`, error);
        process.exit(1);
      }
    });
  });

  try {
    await testConnection();
    await connectRedis();

    const { initializeBlockedIPsCache } = await import('./middleware/ip-blocker.js');
    await initializeBlockedIPsCache();

    const port = env.PORT;
    await app.listen({ port, host: env.HOST });

    logger.info(`🚀 Worker ${cluster.worker?.id || 'single'} running on http://${env.HOST}:${port}`);
  } catch (error) {
    logger.error(`Worker ${cluster.worker?.id || 'single'} failed to start`, error);
    process.exit(1);
  }
}

/**
 * Main bootstrap function
 */
function bootstrap(): void {
  const isClusteringEnabled = env.ENABLE_CLUSTERING;
  
  if (isClusteringEnabled && cluster.isPrimary) {
    const numCPUs = env.WEB_CONCURRENCY > 0 
      ? env.WEB_CONCURRENCY 
      : (os.availableParallelism?.() || os.cpus().length);

    logger.info(`Primary process ${process.pid} is running`);
    logger.info(`Scaling to ${numCPUs} CPU cores...`);

    // Fork workers
    for (let i = 0; i < numCPUs; i++) {
      cluster.fork();
    }

    cluster.on('exit', (worker, code, signal) => {
      logger.warn(`Worker ${worker.process.pid} died (code: ${code}, signal: ${signal}). Reviving...`);
      cluster.fork();
    });

    // Primary process health check logging
    logger.info(`✅ Multi-core optimization active (Phase 4.1)`);
  } else {
    startWorker();
  }
}

bootstrap();
