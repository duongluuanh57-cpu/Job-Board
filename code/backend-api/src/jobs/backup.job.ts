import cron from 'node-cron';
import { backupService } from '../services/backup.service.js';
import { logger } from '../utils/logger.js';

export class BackupJob {
  private dailyBackupTask?: ReturnType<typeof cron.schedule>;
  private weeklyCleanupTask?: ReturnType<typeof cron.schedule>;

  /**
   * Start automated backup jobs
   */
  start(): void {
    // Daily backup at 2 AM
    this.dailyBackupTask = cron.schedule('0 2 * * *', async () => {
      logger.info('Starting scheduled daily backup');
      
      try {
        const result = await backupService.createLogicalBackup({
          compress: true,
          includeData: true,
        });

        if (result.success) {
          logger.info('Scheduled backup completed successfully', {
            filePath: result.filePath,
            size: result.size,
            duration: result.duration,
          });

          // Verify backup
          if (result.filePath) {
            const isValid = await backupService.verifyBackup(result.filePath);
            if (!isValid) {
              logger.error('Backup verification failed', { filePath: result.filePath });
            }
          }
        } else {
          logger.error('Scheduled backup failed', { error: result.error });
        }
      } catch (error) {
        logger.error('Backup job error', { error });
      }
    });

    // Weekly cleanup on Sunday at 3 AM
    this.weeklyCleanupTask = cron.schedule('0 3 * * 0', async () => {
      logger.info('Starting scheduled backup cleanup');
      
      try {
        const deletedCount = await backupService.cleanupOldBackups(30);
        logger.info('Backup cleanup completed', { deletedCount });
      } catch (error) {
        logger.error('Backup cleanup error', { error });
      }
    });

    logger.info('Backup jobs started', {
      dailyBackup: '2 AM daily',
      weeklyCleanup: '3 AM Sunday',
    });
  }

  /**
   * Stop automated backup jobs
   */
  stop(): void {
    if (this.dailyBackupTask) {
      this.dailyBackupTask.stop();
    }

    if (this.weeklyCleanupTask) {
      this.weeklyCleanupTask.stop();
    }

    logger.info('Backup jobs stopped');
  }

  /**
   * Run backup immediately (manual trigger)
   */
  async runNow(): Promise<void> {
    logger.info('Running manual backup');
    
    const result = await backupService.createLogicalBackup({
      compress: true,
      includeData: true,
    });

    if (result.success) {
      logger.info('Manual backup completed', {
        filePath: result.filePath,
        size: result.size,
        duration: result.duration,
      });
    } else {
      logger.error('Manual backup failed', { error: result.error });
      throw new Error(result.error);
    }
  }
}

export const backupJob = new BackupJob();
