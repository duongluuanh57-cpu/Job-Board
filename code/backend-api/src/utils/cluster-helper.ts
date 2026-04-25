import cluster from 'node:cluster';

/**
 * Checks if the current process is the primary process or the first worker.
 * Useful for limiting side effects (logs, cron jobs) in clustered environments.
 */
export function isFirstWorker(): boolean {
  return !cluster.worker || cluster.worker.id === 1;
}

/**
 * Executes a callback only if the current process is the first worker.
 */
export function runOnFirstWorker(callback: () => void): void {
  if (isFirstWorker()) {
    callback();
  }
}
