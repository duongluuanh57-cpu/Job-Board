import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import { getTestDb } from './test-db';

export interface TestUser {
  id: number;
  email: string;
  name: string;
  role: 'user' | 'admin' | 'employer';
  password?: string;
}

export interface JWTPayload {
  userId: number;
  email: string;
  role: 'user' | 'admin' | 'employer';
}

export function generateTestToken(payload: JWTPayload): string {
  const secret = process.env.JWT_SECRET || 'test-jwt-secret-key-minimum-32-characters-for-testing';
  return jwt.sign(payload, secret, { expiresIn: '1h' });
}

export function generateTestRefreshToken(payload: JWTPayload): string {
  const secret = process.env.JWT_REFRESH_SECRET || 'test-refresh-secret-key-minimum-32-characters-for-testing';
  return jwt.sign(payload, secret, { expiresIn: '7d' });
}

export function createAuthHeaders(token: string): Record<string, string> {
  return {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  };
}

export async function createTestUser(userData: Partial<TestUser> & { password?: string } = {}): Promise<TestUser> {
  const db = getTestDb();
  
  const defaultUser = {
    email: `test-${Date.now()}@example.com`,
    name: 'Test User',
    role: 'user' as const,
    password: 'password123'
  };

  const user = { ...defaultUser, ...userData };
  const passwordHash = await bcrypt.hash(user.password || 'password123', 10);

  const [result] = await db.execute(
    `INSERT INTO users (email, password_hash, name, role) VALUES (?, ?, ?, ?)`,
    [user.email, passwordHash, user.name, user.role]
  ) as any;

  return {
    id: result.insertId,
    email: user.email,
    name: user.name,
    role: user.role,
    password: user.password
  };
}

export async function createTestAdmin(): Promise<TestUser> {
  return createTestUser({
    email: `admin-${Date.now()}@example.com`,
    role: 'admin',
    name: 'Admin User'
  });
}

export function createTestUserToken(user: TestUser): string {
  return generateTestToken({
    userId: user.id,
    email: user.email,
    role: user.role
  });
}

/**
 * Alias for createTestUserToken used in some tests
 */
export const generateAuthToken = createTestUserToken;

export function createTestAdminToken(admin: TestUser): string {
  return generateTestToken({
    userId: admin.id,
    email: admin.email,
    role: admin.role
  });
}

export async function verifyTestToken(token: string): Promise<JWTPayload> {
  const secret = process.env.JWT_SECRET || 'test-jwt-secret-key-minimum-32-characters-for-testing';
  return jwt.verify(token, secret) as JWTPayload;
}

export function extractTokenFromHeader(authHeader: string): string {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new Error('Invalid authorization header');
  }
  return authHeader.substring(7);
}