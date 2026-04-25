import { FastifyInstance } from 'fastify';
import { performanceMonitorService } from '../services/performance-monitor.service.js';

export async function monitoringRoutes(fastify: FastifyInstance) {
  // Get slow queries
  fastify.get('/monitoring/slow-queries', async (request: any, _reply) => {
    const limit = parseInt(request.query.limit as string) || 10;
    const slowQueries = await performanceMonitorService.getSlowQueries(limit);
    
    return {
      success: true,
      data: slowQueries,
      count: slowQueries.length,
    };
  });

  // Get table I/O statistics
  fastify.get('/monitoring/table-io', async (request: any, _reply) => {
    const limit = parseInt(request.query.limit as string) || 20;
    const tableIO = await performanceMonitorService.getTableIOStats(limit);
    
    return {
      success: true,
      data: tableIO,
      count: tableIO.length,
    };
  });

  // Get index usage statistics
  fastify.get('/monitoring/index-usage', async (request: any, _reply) => {
    const limit = parseInt(request.query.limit as string) || 20;
    const indexUsage = await performanceMonitorService.getIndexUsage(limit);
    
    return {
      success: true,
      data: indexUsage,
      count: indexUsage.length,
    };
  });

  // Get unused indexes
  fastify.get('/monitoring/unused-indexes', async (_request, _reply) => {
    const unusedIndexes = await performanceMonitorService.getUnusedIndexes();
    
    return {
      success: true,
      data: unusedIndexes,
      count: unusedIndexes.length,
    };
  });

  // Get comprehensive performance report
  fastify.get('/monitoring/performance-report', async (_request, _reply) => {
    const report = await performanceMonitorService.getPerformanceReport();
    
    return {
      success: true,
      data: report,
      summary: {
        slowQueriesCount: report.slowQueries.length,
        tablesMonitored: report.tableIO.length,
        indexesUsed: report.indexUsage.length,
        unusedIndexes: report.unusedIndexes.length,
      },
    };
  });

  // Reset performance schema statistics
  fastify.post('/monitoring/reset-stats', async (_request, _reply) => {
    await performanceMonitorService.resetStatistics();
    
    return {
      success: true,
      message: 'Performance schema statistics reset successfully',
    };
  });

  // Check performance schema status
  fastify.get('/monitoring/status', async (_request, _reply) => {
    const isEnabled = await performanceMonitorService.ensurePerformanceSchemaEnabled();
    
    return {
      success: true,
      performanceSchemaEnabled: isEnabled,
      message: isEnabled 
        ? 'Performance Schema is enabled and ready'
        : 'Performance Schema is not enabled. Please enable it in MySQL configuration.',
    };
  });
}
