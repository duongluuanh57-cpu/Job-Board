import v8 from 'v8';
import fs from 'fs';
import path from 'path';
import { logger } from './logger.js';

/**
 * Utility to generate heap snapshots for memory leak analysis
 * Phase 3.1: Performance Profiling
 */
export const generateHeapSnapshot = (label: string = 'manual'): string => {
  const snapshotPath = path.resolve(process.cwd(), `heap-${label}-${Date.now()}.heapsnapshot`);
  
  logger.info(`Generating heap snapshot: ${snapshotPath}`);
  
  const snapshotStream = v8.getHeapSnapshot();
  const fileStream = fs.createWriteStream(snapshotPath);
  
  snapshotStream.pipe(fileStream);
  
  fileStream.on('finish', () => {
    logger.info(`Heap snapshot generated successfully: ${snapshotPath}`);
  });

  return snapshotPath;
};

/**
 * Set up a listener for SIGUSR2 to trigger a heap snapshot
 * usage: kill -USR2 <pid>
 */
export const setupHeapSnapshotListener = (): void => {
  process.on('SIGUSR2', () => {
    logger.warn('Received SIGUSR2, triggering heap snapshot...');
    generateHeapSnapshot('sigusr2');
  });
};
