import cluster from 'node:cluster';
import { FastifyInstance } from 'fastify';
import { serviceRegistry } from '../services/service-registry.js';
import { logger } from '../utils/logger.js';
import { backupJob } from '../jobs/backup.job.js';
import { indexMaintenanceJob } from '../jobs/index-maintenance.job.js';
import { partitionMaintenanceJob } from '../jobs/partition-maintenance.job.js';

export async function registerMonitoringService(app: FastifyInstance): Promise<void> {
  const isFirstWorker = !cluster.worker || cluster.worker.id === 1;

  // Register service in registry
  serviceRegistry.register({
    name: 'monitoring-service',
    version: '1.0.0',
    status: 'starting',
    metadata: {
      description: 'Database monitoring, backup, and security service',
      endpoints: ['/monitoring', '/backup', '/security'],
      features: ['performance-monitoring', 'automated-backups', 'security-audit'],
    },
  });

  // Register routes
  const { monitoringRoutes } = await import('../routes/monitoring.js');
  await app.register(monitoringRoutes, { prefix: '/monitoring' });
  
  const { backupRoutes } = await import('../routes/backup.js');
  await app.register(backupRoutes, { prefix: '/backup' });
  
  const { securityRoutes } = await import('../routes/security.js');
  await app.register(securityRoutes, { prefix: '/security' });

  // Start automated maintenance jobs (Worker 1 only)
  if (isFirstWorker) {
    backupJob.start();
    indexMaintenanceJob.start();
    partitionMaintenanceJob.start();
    logger.info('Automated maintenance jobs (Backup, Index, Partition) started');
  }

  // Mark service as healthy
  serviceRegistry.updateStatus('monitoring-service', 'healthy');
  if (isFirstWorker) {
    logger.info('Monitoring Service registered and healthy');
  }
}

export async function shutdownMonitoringService(): Promise<void> {
  const isFirstWorker = !cluster.worker || cluster.worker.id === 1;
  serviceRegistry.updateStatus('monitoring-service', 'stopping');
  
  // Stop automated maintenance jobs
  if (isFirstWorker) {
    backupJob.stop();
    indexMaintenanceJob.stop();
    partitionMaintenanceJob.stop();
    logger.info('Automated maintenance jobs stopped');
  }
  
  // Cleanup logic here
  serviceRegistry.unregister('monitoring-service');
  if (isFirstWorker) {
    logger.info('Monitoring Service shutdown complete');
  }
}
