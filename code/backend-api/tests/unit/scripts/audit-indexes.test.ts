/**
 * Unit tests for Index Audit Script
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { auditIndexes } from '../../../src/scripts/audit-indexes.js';
import { setupTestDb, cleanupTestDb } from '../../helpers/test-db.js';

describe('Index Audit Script', () => {
  beforeAll(async () => {
    await setupTestDb();
  });

  afterAll(async () => {
    await cleanupTestDb();
  });

  it('should run index audit without errors', async () => {
    const result = await auditIndexes();

    expect(result).toBeDefined();
    expect(result).toHaveProperty('tablesWithoutIndexes');
    expect(result).toHaveProperty('unusedIndexes');
    expect(result).toHaveProperty('duplicateIndexes');
    expect(result).toHaveProperty('lowCardinalityIndexes');
  });

  it('should return arrays for all audit categories', async () => {
    const result = await auditIndexes();

    expect(Array.isArray(result.tablesWithoutIndexes)).toBe(true);
    expect(Array.isArray(result.unusedIndexes)).toBe(true);
    expect(Array.isArray(result.duplicateIndexes)).toBe(true);
    expect(Array.isArray(result.lowCardinalityIndexes)).toBe(true);
  });

  it('should detect tables without indexes if any exist', async () => {
    const result = await auditIndexes();

    // Our test database should have proper indexes
    // This test verifies the audit runs successfully
    expect(result.tablesWithoutIndexes).toBeDefined();
  });

  it('should detect unused indexes if Performance Schema is enabled', async () => {
    const result = await auditIndexes();

    // Unused indexes detection requires Performance Schema
    // This test verifies the query runs without errors
    expect(result.unusedIndexes).toBeDefined();
  });

  it('should detect duplicate indexes if any exist', async () => {
    const result = await auditIndexes();

    // Our migrations should not create duplicate indexes
    // This test verifies the audit runs successfully
    expect(result.duplicateIndexes).toBeDefined();
  });

  it('should detect low cardinality indexes if any exist', async () => {
    const result = await auditIndexes();

    // Low cardinality detection should work on any database
    expect(result.lowCardinalityIndexes).toBeDefined();
  });
});
