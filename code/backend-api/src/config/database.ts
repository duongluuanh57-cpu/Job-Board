import mysql from 'mysql2/promise';
import { env } from './env.js';

export const dbConfig = {
  host: env.DB_HOST,
  port: env.DB_PORT,
  user: env.DB_USER,
  password: env.DB_PASSWORD,
  database: env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 50,
  maxIdle: 10,
  idleTimeout: 60000,
  queueLimit: 0,
  enableKeepAlive: true,
  keepAliveInitialDelay: 10000,
};

let writePool: mysql.Pool | null = null;
let readPools: mysql.Pool[] = [];

export function getPool(): mysql.Pool {
  if (!writePool) {
    writePool = mysql.createPool(dbConfig);
  }
  return writePool;
}

export function getWriter(): mysql.Pool {
  return getPool();
}

export function getReader(): mysql.Pool {
  if (readPools.length === 0) {
    // Fallback to write pool if no replicas configured
    return getPool();
  }
  // Random load balancing between replicas
  return readPools[Math.floor(Math.random() * readPools.length)];
}

export async function closePool(): Promise<void> {
  if (writePool) {
    await writePool.end();
    writePool = null;
  }
  for (const pool of readPools) {
    await pool.end();
  }
  readPools = [];
}

export async function testConnection(): Promise<void> {
  const connection = await getWriter().getConnection();
  try {
    await connection.ping();
    console.log('✓ Database connection successful (Writer)');
  } finally {
    connection.release();
  }
}

// Pool monitoring interval
let monitoringInterval: ReturnType<typeof setInterval> | null = null;

/**
 * Start periodic pool monitoring
 */
export function startPoolMonitoring(): void {
  if (monitoringInterval) return; // Already started

  // Lazy import to avoid circular dependency
  import('../utils/pool-monitor.js').then(({ poolMonitor }) => {
    // Monitor every 30 seconds
    monitoringInterval = setInterval(() => {
      if (writePool) {
        poolMonitor.captureMetrics('writer', writePool);
        
        // Check pool health
        if (!poolMonitor.isPoolHealthy('writer')) {
          console.warn('⚠️ Writer pool health check failed');
        }
      }

      // Monitor read pools
      readPools.forEach((pool, index) => {
        poolMonitor.captureMetrics(`reader-${index}`, pool);
        
        if (!poolMonitor.isPoolHealthy(`reader-${index}`)) {
          console.warn(`⚠️ Reader pool ${index} health check failed`);
        }
      });
    }, 30000); // 30 seconds
  });
}

/**
 * Stop pool monitoring
 */
export function stopPoolMonitoring(): void {
  if (monitoringInterval) {
    clearInterval(monitoringInterval);
    monitoringInterval = null;
  }
}

/**
 * Get pool metrics for monitoring
 */
export async function getPoolMetrics() {
  const { poolMonitor } = await import('../utils/pool-monitor.js');
  return {
    writer: poolMonitor.getCurrentMetrics('writer'),
    readers: readPools.map((_, index) => poolMonitor.getCurrentMetrics(`reader-${index}`)),
    writerAverage: poolMonitor.getAverageMetrics('writer', 5),
    writerMemory: poolMonitor.estimateMemoryUsage('writer'),
  };
}
