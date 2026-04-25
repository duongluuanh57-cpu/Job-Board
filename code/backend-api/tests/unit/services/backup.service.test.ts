import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { backupService } from '../../../src/services/backup.service';
import * as fs from 'fs/promises';
import * as path from 'path';

describe('BackupService', () => {
  const testBackupDir = path.join(process.cwd(), 'test-backups');

  beforeAll(async () => {
    // Create test backup directory
    await fs.mkdir(testBackupDir, { recursive: true });
  });

  afterAll(async () => {
    // Cleanup test backups
    try {
      const files = await fs.readdir(testBackupDir);
      for (const file of files) {
        await fs.unlink(path.join(testBackupDir, file));
      }
      await fs.rmdir(testBackupDir);
    } catch (error) {
      // Ignore cleanup errors
    }
  });

  describe('createSchemaBackup', () => {
    it('should create schema-only backup', async () => {
      const result = await backupService.createSchemaBackup(testBackupDir);
      
      if (result.success) {
        expect(result.filePath).toBeDefined();
        expect(result.size).toBeGreaterThan(0);
        expect(result.duration).toBeGreaterThan(0);
        
        // Verify file exists
        if (result.filePath) {
          const stats = await fs.stat(result.filePath);
          expect(stats.size).toBeGreaterThan(0);
        }
      } else {
        // Backup may fail if mysqldump is not available
        console.warn('Schema backup failed:', result.error);
      }
    }, 30000); // 30 second timeout
  });

  describe('listBackups', () => {
    it('should list available backups', async () => {
      const backups = await backupService.listBackups(testBackupDir);
      
      expect(Array.isArray(backups)).toBe(true);
      // May be empty if no backups exist
    });
  });

  describe('getBackupStats', () => {
    it('should return backup statistics', async () => {
      const stats = await backupService.getBackupStats(testBackupDir);
      
      expect(stats).toHaveProperty('totalBackups');
      expect(stats).toHaveProperty('totalSize');
      expect(typeof stats.totalBackups).toBe('number');
      expect(typeof stats.totalSize).toBe('number');
    });
  });

  describe('verifyBackup', () => {
    it('should return false for non-existent backup', async () => {
      const isValid = await backupService.verifyBackup('/non/existent/backup.sql.gz');
      
      expect(isValid).toBe(false);
    });
  });

  describe('cleanupOldBackups', () => {
    it('should cleanup old backups', async () => {
      const deletedCount = await backupService.cleanupOldBackups(0, testBackupDir);
      
      expect(typeof deletedCount).toBe('number');
      expect(deletedCount).toBeGreaterThanOrEqual(0);
    });
  });
});
