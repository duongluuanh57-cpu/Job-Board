import { beforeAll, afterAll, vi } from 'vitest';
import { setupMockDb, cleanupMockDb, getMockDb } from './helpers/mock-db';

// ─── Environment ─────────────────────────────────────────────────────────────
process.env.NODE_ENV = 'test';
process.env.DB_HOST = 'localhost';
process.env.DB_PORT = '3306';
process.env.DB_USER = 'root';
process.env.DB_PASSWORD = 'password';
process.env.DB_NAME = 'backend_api_test';
process.env.DB_CONNECTION_LIMIT = '5';
process.env.JWT_SECRET = 'test-jwt-secret-key-minimum-32-characters-for-testing';
process.env.JWT_EXPIRES_IN = '7d';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-key-minimum-32-characters-for-testing';
process.env.JWT_REFRESH_EXPIRES_IN = '30d';
process.env.RATE_LIMIT_MAX = '1000';
process.env.RATE_LIMIT_TIME_WINDOW = '60000';
process.env.CORS_ORIGIN = '*';
process.env.PORT = '4001';
process.env.HOST = '0.0.0.0';

// ─── Mock database module globally ───────────────────────────────────────────
// This runs before any src/ import, so getPool() always returns mockDb.
vi.mock('../src/config/database.js', async () => {
  const { getMockDb } = await import('./helpers/mock-db');
  return {
    getPool: () => getMockDb(),
    getWriter: () => getMockDb(),
    getReader: () => getMockDb(),
    closePool: async () => {},
    testConnection: async () => {},
    dbConfig: {},
  };
});

// ─── Global setup / teardown ─────────────────────────────────────────────────
beforeAll(async () => {
  await setupMockDb();
  console.log('✅ Mock database initialized');
});

afterAll(async () => {
  await cleanupMockDb();
  console.log('✅ Test environment cleaned up');
});
