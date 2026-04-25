import { FastifyInstance } from 'fastify';
import { backupService } from '../services/backup.service.js';
import { backupJob } from '../jobs/backup.job.js';

export async function backupRoutes(fastify: FastifyInstance) {
  // Create a new backup
  fastify.post('/backup/create', async (request, reply) => {
    const { compress = true, includeData = true, tables } = request.body as {
      compress?: boolean;
      includeData?: boolean;
      tables?: string[];
    };

    const result = await backupService.createLogicalBackup({
      compress,
      includeData,
      tables,
    });

    if (result.success) {
      return {
        success: true,
        message: 'Backup created successfully',
        data: {
          filePath: result.filePath,
          size: result.size,
          duration: result.duration,
        },
      };
    } else {
      reply.code(500);
      return {
        success: false,
        message: 'Backup failed',
        error: result.error,
      };
    }
  });

  // Create schema-only backup
  fastify.post('/backup/create-schema', async (_request, reply) => {
    const result = await backupService.createSchemaBackup();

    if (result.success) {
      return {
        success: true,
        message: 'Schema backup created successfully',
        data: {
          filePath: result.filePath,
          size: result.size,
          duration: result.duration,
        },
      };
    } else {
      reply.code(500);
      return {
        success: false,
        message: 'Schema backup failed',
        error: result.error,
      };
    }
  });

  // List available backups
  fastify.get('/backup/list', async (_request, _reply) => {
    const backups = await backupService.listBackups();

    return {
      success: true,
      data: backups,
      count: backups.length,
    };
  });

  // Get backup statistics
  fastify.get('/backup/stats', async (_request, _reply) => {
    const stats = await backupService.getBackupStats();

    return {
      success: true,
      data: stats,
    };
  });

  // Verify a backup
  fastify.post('/backup/verify', async (request, reply) => {
    const { filePath } = request.body as { filePath: string };

    if (!filePath) {
      reply.code(400);
      return {
        success: false,
        message: 'filePath is required',
      };
    }

    const isValid = await backupService.verifyBackup(filePath);

    return {
      success: true,
      data: {
        filePath,
        isValid,
      },
    };
  });

  // Restore from backup
  fastify.post('/backup/restore', async (request, reply) => {
    const { filePath } = request.body as { filePath: string };

    if (!filePath) {
      reply.code(400);
      return {
        success: false,
        message: 'filePath is required',
      };
    }

    const result = await backupService.restoreBackup(filePath);

    if (result.success) {
      return {
        success: true,
        message: 'Backup restored successfully',
        data: {
          filePath: result.filePath,
          duration: result.duration,
        },
      };
    } else {
      reply.code(500);
      return {
        success: false,
        message: 'Backup restore failed',
        error: result.error,
      };
    }
  });

  // Cleanup old backups
  fastify.post('/backup/cleanup', async (request, _reply) => {
    const { retentionDays = 30 } = request.body as { retentionDays?: number };

    const deletedCount = await backupService.cleanupOldBackups(retentionDays);

    return {
      success: true,
      message: `Cleaned up ${deletedCount} old backup(s)`,
      data: {
        deletedCount,
        retentionDays,
      },
    };
  });

  // Trigger manual backup job
  fastify.post('/backup/run-job', async (_request, reply) => {
    try {
      await backupJob.runNow();

      return {
        success: true,
        message: 'Backup job completed successfully',
      };
    } catch (error) {
      reply.code(500);
      return {
        success: false,
        message: 'Backup job failed',
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  });
}
