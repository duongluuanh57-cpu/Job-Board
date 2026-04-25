import type { Pool, RowDataPacket, ResultSetHeader } from 'mysql2/promise';
import { BaseRepository, type CursorPaginationResult } from './base.repository.js';
import type { PaginationQuery } from '../types/api.js';
import { trackDatabaseQuery } from '../utils/metrics-helpers.js';
import type { FastifyRequest } from 'fastify';
import crypto from 'crypto';

export interface UserRow extends RowDataPacket {
  id: number;
  email: string;
  password_hash: string;
  name: string;
  phone: string | null;
  role: 'user' | 'employer' | 'admin' | 'subadmin';
  company_name: string | null;
  status: 'active' | 'inactive' | 'suspended';
  email_verified_at: Date | null;
  refresh_token: string | null;
  refresh_token_expires_at: Date | null;
  created_at: Date;
  updated_at: Date;
  deleted_at: Date | null;
}

export interface CreateUserData {
  email: string;
  password_hash: string;
  name: string;
  phone?: string;
  role?: 'user' | 'employer';
  company_name?: string | null;
}

export interface UpdateUserData {
  name?: string;
  phone?: string;
  status?: 'active' | 'inactive' | 'suspended';
}

export interface UserFilters {
  status?: string;
  email?: string;
}

export class UserRepository extends BaseRepository<UserRow> {
  constructor(writerPool?: Pool, readerPool?: Pool) {
    super('users', writerPool, readerPool);
  }

  async findByEmail(email: string, req?: FastifyRequest): Promise<UserRow | null> {
    const [rows] = await trackDatabaseQuery('SELECT', this.tableName, async () => {
      return await this.readerPool.execute<UserRow[]>(
        'SELECT * FROM users WHERE email = ? AND deleted_at IS NULL',
        [email]
      );
    }, req);
    return rows[0] || null;
  }

  async list(
    pagination: PaginationQuery,
    filters: UserFilters = {}
  ): Promise<CursorPaginationResult<UserRow>> {
    const conditions: string[] = ['deleted_at IS NULL'];
    const params: (string | number)[] = [];

    // Apply filters
    if (filters.status) {
      conditions.push('status = ?');
      params.push(filters.status);
    }

    if (filters.email) {
      conditions.push('email LIKE ?');
      params.push(`%${filters.email}%`);
    }

    // Cursor pagination
    if (pagination.cursor) {
      const cursorId = this.decodeCursor(pagination.cursor);
      if (cursorId) {
        conditions.push('id > ?');
        params.push(cursorId);
      }
    }

    const whereClause = conditions.join(' AND ');
    const query = `
      SELECT id, email, name, phone, role, company_name, status, email_verified_at, created_at, updated_at
      FROM ${this.tableName}
      WHERE ${whereClause}
      ORDER BY id ASC
      LIMIT ?
    `;

    return this.paginateByCursor(query, params, pagination);
  }

  async verifyEmail(id: number): Promise<void> {
    await this.writerPool.execute(
      'UPDATE users SET email_verified_at = NOW() WHERE id = ? AND deleted_at IS NULL',
      [id]
    );
  }

  async updateStatus(id: number, status: 'active' | 'inactive' | 'suspended'): Promise<void> {
    await this.writerPool.execute(
      'UPDATE users SET status = ?, updated_at = NOW() WHERE id = ? AND deleted_at IS NULL',
      [status, id]
    );
  }

  /**
   * Save hashed refresh token to database
   * Optimized: Using SHA-256 instead of Bcrypt for tokens (Phase 3.1)
   */
  async saveRefreshToken(userId: number, hashedToken: string, expiresAt: Date, req?: FastifyRequest): Promise<void> {
    await trackDatabaseQuery('UPDATE', this.tableName, async () => {
      return await this.writerPool.execute(
        'UPDATE users SET refresh_token = ?, refresh_token_expires_at = ?, updated_at = NOW() WHERE id = ? AND deleted_at IS NULL',
        [hashedToken, expiresAt, userId]
      );
    }, req);
  }

  /**
   * Validate refresh token against stored hash
   */
  async validateRefreshToken(userId: number, token: string, req?: FastifyRequest): Promise<boolean> {
    const [rows] = await trackDatabaseQuery('SELECT', this.tableName, async () => {
      return await this.readerPool.execute<UserRow[]>(
        'SELECT refresh_token, refresh_token_expires_at FROM users WHERE id = ? AND deleted_at IS NULL',
        [userId]
      );
    }, req);

    const user = rows[0];
    if (!user || !user.refresh_token || !user.refresh_token_expires_at) {
      return false;
    }

    // Check if token expired
    if (new Date() > new Date(user.refresh_token_expires_at)) {
      return false;
    }

    // Optimized: Simple high-entropy comparison or SHA-256
    const hashedInput = crypto.createHash('sha256').update(token).digest('hex');
    return crypto.timingSafeEqual(Buffer.from(user.refresh_token), Buffer.from(hashedInput));
  }

  /**
   * Revoke refresh token (logout)
   */
  async revokeRefreshToken(userId: number): Promise<void> {
    await this.writerPool.execute(
      'UPDATE users SET refresh_token = NULL, refresh_token_expires_at = NULL, updated_at = NOW() WHERE id = ? AND deleted_at IS NULL',
      [userId]
    );
  }

  /**
   * Cleanup expired refresh tokens (run as cron job)
   */
  async cleanupExpiredTokens(): Promise<number> {
    const [result] = await this.writerPool.execute<ResultSetHeader>(
      'UPDATE users SET refresh_token = NULL, refresh_token_expires_at = NULL WHERE refresh_token_expires_at < NOW() AND deleted_at IS NULL'
    );
    return result.affectedRows || 0;
  }
}
