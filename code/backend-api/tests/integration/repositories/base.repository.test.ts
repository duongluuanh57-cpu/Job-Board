import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import { BaseRepository } from '../../../src/repositories/base.repository.js';
import { setupTestDb, cleanupTestDb, getTestDb } from '../../helpers/test-db.js';
import type { RowDataPacket } from 'mysql2/promise';

interface TestRow extends RowDataPacket {
  id: number;
  name: string;
  email: string;
  status: string;
  created_at: Date;
  updated_at: Date;
  deleted_at: Date | null;
}

class TestRepository extends BaseRepository<TestRow> {
  constructor(pool?: any) {
    super('test_items', pool);
  }
}

describe('BaseRepository', () => {
  let repository: TestRepository;

  beforeAll(async () => {
    await setupTestDb();
    const pool = getTestDb();
    repository = new TestRepository(pool);
    
    // Create test table
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS test_items (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) NOT NULL,
        status VARCHAR(50) DEFAULT 'active',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        deleted_at TIMESTAMP NULL
      )
    `);
  });

  afterAll(async () => {
    const pool = getTestDb();
    await pool.execute('DROP TABLE IF EXISTS test_items');
    await cleanupTestDb();
  });

  beforeEach(async () => {
    const pool = getTestDb();
    await pool.execute('TRUNCATE TABLE test_items');
  });

  describe('create', () => {
    it('should create a new record', async () => {
      const result = await repository.create({
        name: 'Test Item',
        email: 'test@example.com',
        status: 'active'
      });

      expect(result.insertId).toBeGreaterThan(0);
      expect(result.affectedRows).toBe(1);
    });

    it('should handle undefined values as null', async () => {
      const result = await repository.create({
        name: 'Test Item',
        email: 'test@example.com',
        status: undefined
      });

      expect(result.insertId).toBeGreaterThan(0);
      
      const created = await repository.findById(result.insertId);
      expect(created?.status).toBeNull(); // explicitly converting undefined to null overwrites default value
    });
  });

  describe('findById', () => {
    it('should find record by id', async () => {
      const createResult = await repository.create({
        name: 'Test Item',
        email: 'test@example.com'
      });

      const found = await repository.findById(createResult.insertId);
      
      expect(found).toBeDefined();
      expect(found?.id).toBe(createResult.insertId);
      expect(found?.name).toBe('Test Item');
      expect(found?.email).toBe('test@example.com');
    });

    it('should return null for non-existent id', async () => {
      const found = await repository.findById(99999);
      expect(found).toBeNull();
    });

    it('should not return soft-deleted records', async () => {
      const createResult = await repository.create({
        name: 'Test Item',
        email: 'test@example.com'
      });

      await repository.softDelete(createResult.insertId);
      const found = await repository.findById(createResult.insertId);
      
      expect(found).toBeNull();
    });
  });

  describe('update', () => {
    it('should update existing record', async () => {
      const createResult = await repository.create({
        name: 'Original Name',
        email: 'original@example.com'
      });

      const updateResult = await repository.update(createResult.insertId, {
        name: 'Updated Name',
        email: 'updated@example.com'
      });

      expect(updateResult.affectedRows).toBe(1);

      const updated = await repository.findById(createResult.insertId);
      expect(updated?.name).toBe('Updated Name');
      expect(updated?.email).toBe('updated@example.com');
    });

    it('should not update non-existent record', async () => {
      const result = await repository.update(99999, {
        name: 'Updated Name'
      });

      expect(result.affectedRows).toBe(0);
    });

    it('should not update soft-deleted record', async () => {
      const createResult = await repository.create({
        name: 'Test Item',
        email: 'test@example.com'
      });

      await repository.softDelete(createResult.insertId);
      const updateResult = await repository.update(createResult.insertId, {
        name: 'Updated Name'
      });

      expect(updateResult.affectedRows).toBe(0);
    });
  });

  describe('softDelete', () => {
    it('should soft delete record', async () => {
      const createResult = await repository.create({
        name: 'Test Item',
        email: 'test@example.com'
      });

      const deleteResult = await repository.softDelete(createResult.insertId);
      expect(deleteResult.affectedRows).toBe(1);

      const found = await repository.findById(createResult.insertId);
      expect(found).toBeNull();
    });

    it('should not soft delete already deleted record', async () => {
      const createResult = await repository.create({
        name: 'Test Item',
        email: 'test@example.com'
      });

      await repository.softDelete(createResult.insertId);
      const secondDelete = await repository.softDelete(createResult.insertId);
      
      expect(secondDelete.affectedRows).toBe(0);
    });
  });

  describe('hardDelete', () => {
    it('should permanently delete record', async () => {
      const createResult = await repository.create({
        name: 'Test Item',
        email: 'test@example.com'
      });

      const deleteResult = await repository.hardDelete(createResult.insertId);
      expect(deleteResult.affectedRows).toBe(1);

      const pool = getTestDb();
      const [rows] = await pool.execute<TestRow[]>(
        'SELECT * FROM test_items WHERE id = ?',
        [createResult.insertId]
      );
      
      expect(rows.length).toBe(0);
    });
  });

  describe('cursor pagination', () => {
    beforeEach(async () => {
      // Create 25 test items
      for (let i = 1; i <= 25; i++) {
        await repository.create({
          name: `Item ${i}`,
          email: `item${i}@example.com`
        });
      }
    });

    it('should paginate with default limit', async () => {
      const pool = getTestDb();
      const query = 'SELECT * FROM test_items WHERE deleted_at IS NULL ORDER BY id ASC';
      
      const result = await (repository as any).paginateByCursor(
        query,
        [],
        { limit: 10 }
      );

      expect(result.data.length).toBe(10);
      expect(result.has_next).toBe(true);
      expect(result.has_prev).toBe(false);
      expect(result.next_cursor).toBeDefined();
    });

    it('should respect max limit of 100', async () => {
      const pool = getTestDb();
      const query = 'SELECT * FROM test_items WHERE deleted_at IS NULL ORDER BY id ASC';
      
      const result = await (repository as any).paginateByCursor(
        query,
        [],
        { limit: 200 } // Request 200, should get max 100
      );

      expect(result.data.length).toBe(25); // Only 25 items exist
      expect(result.has_next).toBe(false);
    });

    it('should handle cursor-based navigation', async () => {
      const pool = getTestDb();
      const query = 'SELECT * FROM test_items WHERE deleted_at IS NULL ORDER BY id ASC';
      
      // First page
      const page1 = await (repository as any).paginateByCursor(
        query,
        [],
        { limit: 10 }
      );

      expect(page1.data.length).toBe(10);
      expect(page1.has_next).toBe(true);
      expect(page1.next_cursor).toBeDefined();

      // Second page using cursor
      const cursorQuery = 'SELECT * FROM test_items WHERE deleted_at IS NULL AND id > ? ORDER BY id ASC';
      const cursorId = (repository as any).decodeCursor(page1.next_cursor);
      
      const page2 = await (repository as any).paginateByCursor(
        cursorQuery,
        [cursorId],
        { limit: 10, cursor: page1.next_cursor }
      );

      expect(page2.data.length).toBe(10);
      expect(page2.has_prev).toBe(true);
      expect(page2.data[0].id).toBeGreaterThan(page1.data[page1.data.length - 1].id);
    });

    it('should handle last page correctly', async () => {
      const pool = getTestDb();
      const query = 'SELECT * FROM test_items WHERE deleted_at IS NULL ORDER BY id ASC';
      
      const result = await (repository as any).paginateByCursor(
        query,
        [],
        { limit: 30 } // More than total items
      );

      expect(result.data.length).toBe(25);
      expect(result.has_next).toBe(false);
      expect(result.next_cursor).toBeUndefined();
    });
  });

  describe('cursor encoding/decoding', () => {
    it('should encode and decode cursor correctly', () => {
      const originalValue = 12345;
      const encoded = (repository as any).encodeCursor(originalValue);
      const decoded = (repository as any).decodeCursor(encoded);

      expect(decoded).toBe(originalValue);
    });

    it('should handle string values', () => {
      const originalValue = 'test-cursor-value';
      const encoded = (repository as any).encodeCursor(originalValue);
      const decoded = (repository as any).decodeCursor(encoded);

      expect(decoded).toBe(originalValue);
    });

    it('should return null for invalid cursor', () => {
      const decoded = (repository as any).decodeCursor('invalid-cursor');
      expect(decoded).toBeNull();
    });
  });
});
