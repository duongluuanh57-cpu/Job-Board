import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import { setupTestDb, cleanupTestDb, closeTestDb } from '../helpers/test-db';
import { createTestUser, createTestAdmin, createTestUserToken, createTestAdminToken, generateTestToken, verifyTestToken } from '../helpers/auth-helper';

describe('Auth Helper Integration Tests', () => {
  beforeAll(async () => {
    await setupTestDb();
  });

  afterAll(async () => {
    await closeTestDb();
  });

  beforeEach(async () => {
    await cleanupTestDb();
  });

  describe('createTestUser', () => {
    it('should create a test user in database', async () => {
      const user = await createTestUser({
        email: 'test@example.com',
        name: 'John Doe'
      });

      expect(user.id).toBeGreaterThan(0);
      expect(user.email).toBe('test@example.com');
      expect((user as any).name).toBe('John Doe');
      expect(user.role).toBe('user');
    });

    it('should create user with default values', async () => {
      const user = await createTestUser();

      expect(user.id).toBeGreaterThan(0);
      expect(user.email).toMatch(/test-\d+@example\.com/);
      expect((user as any).name).toBe('Test User');
      expect(user.role).toBe('user');
    });
  });

  describe('createTestAdmin', () => {
    it('should create a test admin user', async () => {
      const admin = await createTestAdmin();

      expect(admin.id).toBeGreaterThan(0);
      expect(admin.email).toMatch(/admin-\d+@example\.com/);
      expect((admin as any).name).toBe('Admin User');
      expect(admin.role).toBe('admin');
    });
  });

  describe('JWT Token Generation', () => {
    it('should generate valid JWT token for user', async () => {
      const user = await createTestUser();
      const token = createTestUserToken(user);

      expect(token).toBeTruthy();
      expect(typeof token).toBe('string');
      expect(token.split('.')).toHaveLength(3); // JWT has 3 parts
    });

    it('should generate valid JWT token for admin', async () => {
      const admin = await createTestAdmin();
      const token = createTestAdminToken(admin);

      expect(token).toBeTruthy();
      expect(typeof token).toBe('string');
      expect(token.split('.')).toHaveLength(3);
    });

    it('should verify JWT token correctly', async () => {
      const user = await createTestUser();
      const token = generateTestToken({
        userId: user.id,
        email: user.email,
        role: user.role
      });

      const payload = await verifyTestToken(token);

      expect(payload.userId).toBe(user.id);
      expect(payload.email).toBe(user.email);
      expect(payload.role).toBe(user.role);
    });
  });

  describe('Multiple Users', () => {
    it('should create multiple users with unique IDs', async () => {
      const user1 = await createTestUser({ email: 'user1@example.com' });
      const user2 = await createTestUser({ email: 'user2@example.com' });
      const admin = await createTestAdmin();

      expect(user1.id).not.toBe(user2.id);
      expect(user1.id).not.toBe(admin.id);
      expect(user2.id).not.toBe(admin.id);

      expect(user1.role).toBe('user');
      expect(user2.role).toBe('user');
      expect(admin.role).toBe('admin');
    });
  });
});