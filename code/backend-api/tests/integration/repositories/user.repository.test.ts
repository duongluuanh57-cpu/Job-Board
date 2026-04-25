import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import { UserRepository } from '../../../src/repositories/user.repository.js';
import { setupTestDb, cleanupTestDb, getTestDb } from '../../helpers/test-db.js';
import bcrypt from 'bcrypt';
import crypto from 'crypto';

describe('UserRepository', () => {
  let repository: UserRepository;

  beforeAll(async () => {
    await setupTestDb();
    const pool = getTestDb();
    repository = new UserRepository(pool);
  });

  afterAll(async () => {
    await cleanupTestDb();
  });

  beforeEach(async () => {
    const pool = getTestDb();
    await pool.execute('DELETE FROM users WHERE email LIKE ?', ['test%@example.com']);
  });

  describe('findByEmail', () => {
    it('should find user by email', async () => {
      const hashedPassword = await bcrypt.hash('password123', 10);
      await repository.create({
        email: 'test1@example.com',
        password_hash: hashedPassword,
        name: 'Test User',
        role: 'user'
      });

      const user = await repository.findByEmail('test1@example.com');
      
      expect(user).toBeDefined();
      expect(user?.email).toBe('test1@example.com');
      expect(user?.name).toBe('Test User');
    });

    it('should return null for non-existent email', async () => {
      const user = await repository.findByEmail('nonexistent@example.com');
      expect(user).toBeNull();
    });

    it('should not return soft-deleted users', async () => {
      const hashedPassword = await bcrypt.hash('password123', 10);
      const createResult = await repository.create({
        email: 'test-deleted@example.com',
        password_hash: hashedPassword,
        name: 'Deleted User',
        role: 'user'
      });

      await repository.softDelete(createResult.insertId);
      const user = await repository.findByEmail('test-deleted@example.com');
      
      expect(user).toBeNull();
    });
  });

  describe('list with filters', () => {
    beforeEach(async () => {
      const hashedPassword = await bcrypt.hash('password123', 10);
      
      await repository.create({
        email: 'test-active@example.com',
        password_hash: hashedPassword,
        name: 'Active User',
        role: 'user',
        status: 'active'
      });

      await repository.create({
        email: 'test-inactive@example.com',
        password_hash: hashedPassword,
        name: 'Inactive User',
        role: 'user',
        status: 'inactive'
      });

      await repository.create({
        email: 'test-suspended@example.com',
        password_hash: hashedPassword,
        name: 'Suspended User',
        role: 'user',
        status: 'suspended'
      });
    });

    it('should filter by status', async () => {
      const result = await repository.list(
        { limit: 10 },
        { status: 'active' }
      );

      expect(result.data.length).toBeGreaterThanOrEqual(1);
      expect(result.data.every(user => user.status === 'active')).toBe(true);
    });

    it('should filter by email pattern', async () => {
      const result = await repository.list(
        { limit: 10 },
        { email: 'test-active' }
      );

      expect(result.data.length).toBe(1);
      expect(result.data[0].email).toBe('test-active@example.com');
    });

    it('should not include password_hash in results', async () => {
      const result = await repository.list({ limit: 10 });

      result.data.forEach(user => {
        expect(user).not.toHaveProperty('password_hash');
      });
    });

    it('should handle pagination', async () => {
      const page1 = await repository.list({ limit: 2 });
      
      expect(page1.data.length).toBe(2);
      
      if (page1.has_next) {
        const page2 = await repository.list({
          limit: 2,
          cursor: page1.next_cursor
        });

        expect(page2.has_prev).toBe(true);
        expect(page2.data[0].id).toBeGreaterThan(page1.data[page1.data.length - 1].id);
      }
    });
  });

  describe('verifyEmail', () => {
    it('should set email_verified_at timestamp', async () => {
      const hashedPassword = await bcrypt.hash('password123', 10);
      const createResult = await repository.create({
        email: 'test-verify@example.com',
        password_hash: hashedPassword,
        name: 'Verify User',
        role: 'user'
      });

      await repository.verifyEmail(createResult.insertId);

      const user = await repository.findById(createResult.insertId);
      expect(user?.email_verified_at).toBeDefined();
      expect(user?.email_verified_at).toBeInstanceOf(Date);
    });
  });

  describe('updateStatus', () => {
    it('should update user status to inactive', async () => {
      const hashedPassword = await bcrypt.hash('password123', 10);
      const createResult = await repository.create({
        email: 'test-status@example.com',
        password_hash: hashedPassword,
        name: 'Status User',
        role: 'user',
        status: 'active'
      });

      await repository.updateStatus(createResult.insertId, 'inactive');

      const user = await repository.findById(createResult.insertId);
      expect(user?.status).toBe('inactive');
    });

    it('should update user status to suspended', async () => {
      const hashedPassword = await bcrypt.hash('password123', 10);
      const createResult = await repository.create({
        email: 'test-suspend@example.com',
        password_hash: hashedPassword,
        name: 'Suspend User',
        role: 'user',
        status: 'active'
      });

      await repository.updateStatus(createResult.insertId, 'suspended');

      const user = await repository.findById(createResult.insertId);
      expect(user?.status).toBe('suspended');
    });
  });

  describe('refresh token management', () => {
    let testUserId: number;

    beforeEach(async () => {
      const hashedPassword = await bcrypt.hash('password123', 10);
      const createResult = await repository.create({
        email: 'test-token@example.com',
        password_hash: hashedPassword,
        name: 'Token User',
        role: 'user'
      });
      testUserId = createResult.insertId;
    });

    describe('saveRefreshToken', () => {
      it('should save hashed refresh token', async () => {
        const token = 'test-refresh-token-123';
        const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
        const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

        await repository.saveRefreshToken(testUserId, hashedToken, expiresAt);

        const user = await repository.findById(testUserId);
        expect(user?.refresh_token).toBeDefined();
        expect(user?.refresh_token_expires_at).toBeDefined();
      });
    });

    describe('validateRefreshToken', () => {
      it('should validate correct refresh token', async () => {
        const token = 'valid-refresh-token';
        const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
        const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

        await repository.saveRefreshToken(testUserId, hashedToken, expiresAt);

        const isValid = await repository.validateRefreshToken(testUserId, token);
        expect(isValid).toBe(true);
      });

      it('should reject incorrect refresh token', async () => {
        const token = 'valid-refresh-token';
        const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
        const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

        await repository.saveRefreshToken(testUserId, hashedToken, expiresAt);

        const isValid = await repository.validateRefreshToken(testUserId, 'wrong-token');
        expect(isValid).toBe(false);
      });

      it('should reject expired refresh token', async () => {
        const token = 'expired-token';
        const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
        const expiresAt = new Date(Date.now() - 1000); // Expired 1 second ago

        await repository.saveRefreshToken(testUserId, hashedToken, expiresAt);

        const isValid = await repository.validateRefreshToken(testUserId, token);
        expect(isValid).toBe(false);
      });

      it('should reject when no token stored', async () => {
        const isValid = await repository.validateRefreshToken(testUserId, 'any-token');
        expect(isValid).toBe(false);
      });
    });

    describe('revokeRefreshToken', () => {
      it('should clear refresh token', async () => {
        const token = 'token-to-revoke';
        const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
        const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

        await repository.saveRefreshToken(testUserId, hashedToken, expiresAt);
        await repository.revokeRefreshToken(testUserId);

        const user = await repository.findById(testUserId);
        expect(user?.refresh_token).toBeNull();
        expect(user?.refresh_token_expires_at).toBeNull();
      });

      it('should make token validation fail after revocation', async () => {
        const token = 'token-to-revoke';
        const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
        const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

        await repository.saveRefreshToken(testUserId, hashedToken, expiresAt);
        await repository.revokeRefreshToken(testUserId);

        const isValid = await repository.validateRefreshToken(testUserId, token);
        expect(isValid).toBe(false);
      });
    });

    describe('cleanupExpiredTokens', () => {
      it('should cleanup expired tokens', async () => {
        // Create user with expired token
        const hashedPassword = await bcrypt.hash('password123', 10);
        const createResult = await repository.create({
          email: 'test-expired@example.com',
          password_hash: hashedPassword,
          name: 'Expired Token User',
          role: 'user'
        });

        const expiredToken = crypto.createHash('sha256').update('expired-token').digest('hex');
        const expiredDate = new Date(Date.now() - 1000);
        await repository.saveRefreshToken(createResult.insertId, expiredToken, expiredDate);

        // Create user with valid token
        const createResult2 = await repository.create({
          email: 'test-valid@example.com',
          password_hash: hashedPassword,
          name: 'Valid Token User',
          role: 'user'
        });

        const validToken = crypto.createHash('sha256').update('valid-token').digest('hex');
        const validDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
        await repository.saveRefreshToken(createResult2.insertId, validToken, validDate);

        // Cleanup
        const cleanedCount = await repository.cleanupExpiredTokens();
        expect(cleanedCount).toBeGreaterThanOrEqual(1);

        // Verify expired token was cleared
        const expiredUser = await repository.findById(createResult.insertId);
        expect(expiredUser?.refresh_token).toBeNull();

        // Verify valid token still exists
        const validUser = await repository.findById(createResult2.insertId);
        expect(validUser?.refresh_token).toBeDefined();
      });
    });
  });

  describe('CRUD operations', () => {
    it('should create user with all fields', async () => {
      const hashedPassword = await bcrypt.hash('password123', 10);
      const result = await repository.create({
        email: 'test-full@example.com',
        password_hash: hashedPassword,
        name: 'Full User',
        phone: '+1234567890',
        role: 'employer',
        company_name: 'Test Company'
      });

      expect(result.insertId).toBeGreaterThan(0);

      const user = await repository.findById(result.insertId);
      expect(user?.email).toBe('test-full@example.com');
      expect(user?.name).toBe('Full User');
      expect(user?.phone).toBe('+1234567890');
      expect(user?.role).toBe('employer');
      expect(user?.company_name).toBe('Test Company');
    });

    it('should update user information', async () => {
      const hashedPassword = await bcrypt.hash('password123', 10);
      const createResult = await repository.create({
        email: 'test-update@example.com',
        password_hash: hashedPassword,
        name: 'Original Name',
        role: 'user'
      });

      await repository.update(createResult.insertId, {
        name: 'Updated Name',
        phone: '+9876543210'
      });

      const user = await repository.findById(createResult.insertId);
      expect(user?.name).toBe('Updated Name');
      expect(user?.phone).toBe('+9876543210');
    });

    it('should soft delete user', async () => {
      const hashedPassword = await bcrypt.hash('password123', 10);
      const createResult = await repository.create({
        email: 'test-soft-delete@example.com',
        password_hash: hashedPassword,
        name: 'Delete User',
        role: 'user'
      });

      await repository.softDelete(createResult.insertId);

      const user = await repository.findById(createResult.insertId);
      expect(user).toBeNull();
    });
  });
});
