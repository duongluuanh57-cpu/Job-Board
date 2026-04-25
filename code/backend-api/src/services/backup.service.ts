import { exec } from 'child_process';
import { promisify } from 'util';
import * as fs from 'fs/promises';
import * as path from 'path';
import { logger } from '../utils/logger';
import { env } from '../config/env';

const execAsync = promisify(exec);

export interface BackupOptions {
  outputDir?: string;
  compress?: boolean;
  includeData?: boolean;
  tables?: string[];
}

export interface BackupResult {
  success: boolean;
  filePath?: string;
  size?: number;
  duration?: number;
  error?: string;
}

export class BackupService {
  private readonly defaultBackupDir = path.join(process.cwd(), 'backups');

  /**
   * Create a logical backup using mysqldump
   */
  async createLogicalBackup(options: BackupOptions = {}): Promise<BackupResult> {
    const startTime = Date.now();
    const {
      outputDir = this.defaultBackupDir,
      compress = true,
      includeData = true,
      tables = [],
    } = options;

    try {
      // Ensure backup directory exists
      await fs.mkdir(outputDir, { recursive: true });

      // Generate backup filename
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const filename = `backup-${timestamp}.sql${compress ? '.gz' : ''}`;
      const filePath = path.join(outputDir, filename);

      // Build mysqldump command
      const dumpOptions = [
        '--single-transaction',
        '--quick',
        '--lock-tables=false',
        '--routines',
        '--triggers',
        '--events',
      ];

      if (!includeData) {
        dumpOptions.push('--no-data');
      }

      // Add authentication
      const authOptions = [
        `-h${env.DB_HOST}`,
        `-P${env.DB_PORT}`,
        `-u${env.DB_USER}`,
        `-p${env.DB_PASSWORD}`,
      ];

      // Build command
      let command = `mysqldump ${authOptions.join(' ')} ${dumpOptions.join(' ')}`;

      if (tables.length > 0) {
        command += ` ${env.DB_NAME} ${tables.join(' ')}`;
      } else {
        command += ` ${env.DB_NAME}`;
      }

      if (compress) {
        command += ` | gzip > "${filePath}"`;
      } else {
        command += ` > "${filePath}"`;
      }

      // Execute backup
      logger.info('Starting logical backup', { filePath });
      await execAsync(command);

      // Get file size
      const stats = await fs.stat(filePath);
      const duration = Date.now() - startTime;

      logger.info('Logical backup completed', {
        filePath,
        size: stats.size,
        duration,
      });

      return {
        success: true,
        filePath,
        size: stats.size,
        duration,
      };
    } catch (error) {
      const duration = Date.now() - startTime;
      logger.error('Logical backup failed', { error, duration });

      return {
        success: false,
        duration,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Create a schema-only backup
   */
  async createSchemaBackup(outputDir?: string): Promise<BackupResult> {
    return this.createLogicalBackup({
      outputDir,
      includeData: false,
      compress: true,
    });
  }

  /**
   * Restore from a backup file
   */
  async restoreBackup(backupFilePath: string): Promise<BackupResult> {
    const startTime = Date.now();

    try {
      // Check if file exists
      await fs.access(backupFilePath);

      // Check if file is compressed
      const isCompressed = backupFilePath.endsWith('.gz');

      // Build restore command
      const authOptions = [
        `-h${env.DB_HOST}`,
        `-P${env.DB_PORT}`,
        `-u${env.DB_USER}`,
        `-p${env.DB_PASSWORD}`,
        env.DB_NAME,
      ];

      let command: string;
      if (isCompressed) {
        command = `gunzip < "${backupFilePath}" | mysql ${authOptions.join(' ')}`;
      } else {
        command = `mysql ${authOptions.join(' ')} < "${backupFilePath}"`;
      }

      // Execute restore
      logger.info('Starting backup restore', { backupFilePath });
      await execAsync(command);

      const duration = Date.now() - startTime;

      logger.info('Backup restore completed', {
        backupFilePath,
        duration,
      });

      return {
        success: true,
        filePath: backupFilePath,
        duration,
      };
    } catch (error) {
      const duration = Date.now() - startTime;
      logger.error('Backup restore failed', { error, duration });

      return {
        success: false,
        duration,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * List available backups
   */
  async listBackups(backupDir?: string): Promise<{
    path: string;
    size: number;
    created: Date;
  }[]> {
    const dir = backupDir || this.defaultBackupDir;

    try {
      const files = await fs.readdir(dir);
      const backupFiles = files.filter(
        (f) => f.startsWith('backup-') && (f.endsWith('.sql') || f.endsWith('.sql.gz'))
      );

      const backups = await Promise.all(
        backupFiles.map(async (file) => {
          const filePath = path.join(dir, file);
          const stats = await fs.stat(filePath);

          return {
            path: filePath,
            size: stats.size,
            created: stats.birthtime,
          };
        })
      );

      return backups.sort((a, b) => b.created.getTime() - a.created.getTime());
    } catch (error) {
      logger.error('Failed to list backups', { error });
      return [];
    }
  }

  /**
   * Delete old backups (retention policy)
   */
  async cleanupOldBackups(retentionDays: number = 30, backupDir?: string): Promise<number> {
    const dir = backupDir || this.defaultBackupDir;
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - retentionDays);

    try {
      const backups = await this.listBackups(dir);
      let deletedCount = 0;

      for (const backup of backups) {
        if (backup.created < cutoffDate) {
          await fs.unlink(backup.path);
          deletedCount++;
          logger.info('Deleted old backup', {
            path: backup.path,
            age: Math.floor((Date.now() - backup.created.getTime()) / (1000 * 60 * 60 * 24)),
          });
        }
      }

      return deletedCount;
    } catch (error) {
      logger.error('Failed to cleanup old backups', { error });
      return 0;
    }
  }

  /**
   * Verify backup integrity
   */
  async verifyBackup(backupFilePath: string): Promise<boolean> {
    try {
      // Check if file exists and is readable
      await fs.access(backupFilePath, fs.constants.R_OK);

      // Check if file is not empty
      const stats = await fs.stat(backupFilePath);
      if (stats.size === 0) {
        logger.error('Backup file is empty', { backupFilePath });
        return false;
      }

      // If compressed, verify gzip integrity
      if (backupFilePath.endsWith('.gz')) {
        try {
          await execAsync(`gzip -t "${backupFilePath}"`);
        } catch (error) {
          logger.error('Backup file is corrupted (gzip test failed)', { backupFilePath });
          return false;
        }
      }

      logger.info('Backup verification passed', { backupFilePath });
      return true;
    } catch (error) {
      logger.error('Backup verification failed', { error, backupFilePath });
      return false;
    }
  }

  /**
   * Get backup statistics
   */
  async getBackupStats(backupDir?: string): Promise<{
    totalBackups: number;
    totalSize: number;
    oldestBackup?: Date;
    newestBackup?: Date;
  }> {
    const backups = await this.listBackups(backupDir);

    if (backups.length === 0) {
      return {
        totalBackups: 0,
        totalSize: 0,
      };
    }

    const totalSize = backups.reduce((sum, backup) => sum + backup.size, 0);
    const oldestBackup = backups[backups.length - 1].created;
    const newestBackup = backups[0].created;

    return {
      totalBackups: backups.length,
      totalSize,
      oldestBackup,
      newestBackup,
    };
  }
}

export const backupService = new BackupService();
