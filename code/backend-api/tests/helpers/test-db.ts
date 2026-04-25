import { setupMockDb, cleanupMockDb, closeMockDb, getMockDb } from './mock-db';

/**
 * Setup test database — always uses MockDatabase in test environment.
 * Real MySQL is not required.
 */
export async function setupTestDb(): Promise<any> {
  return setupMockDb();
}

export async function cleanupTestDb(): Promise<void> {
  await cleanupMockDb();
}

export async function closeTestDb(): Promise<void> {
  await closeMockDb();
}

export function getTestDb(): any {
  return getMockDb();
}
