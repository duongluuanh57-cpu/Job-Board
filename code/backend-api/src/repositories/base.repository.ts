import type { Pool, RowDataPacket, ResultSetHeader } from 'mysql2/promise';
import { getWriter, getReader } from '../config/database.js';
import type { PaginationQuery } from '../types/api.js';
import { trackDatabaseQuery } from '../utils/metrics-helpers.js';
import type { FastifyRequest } from 'fastify';

export interface CursorPaginationResult<T> {
  data: T[];
  has_next: boolean;
  has_prev: boolean;
  next_cursor?: string;
  prev_cursor?: string;
}

export abstract class BaseRepository<T extends RowDataPacket> {
  protected writerPool: Pool;
  protected readerPool: Pool;
  protected tableName: string;

  constructor(tableName: string, writerPool?: Pool, readerPool?: Pool) {
    this.writerPool = writerPool || getWriter();
    this.readerPool = readerPool || getReader();
    this.tableName = tableName;
  }

  // Cursor-based pagination (scalable for large datasets)
  protected async paginateByCursor(
    query: string,
    params: (string | number | boolean | null)[],
    pagination: PaginationQuery,
    req?: FastifyRequest,
    cursorField = 'id'
  ): Promise<CursorPaginationResult<T>> {
    const limit = Math.min(pagination.limit || 20, 100); // Max 100 items
    
    // Inline LIMIT as integer literal — mysql2 prepared statements
    // don't support LIMIT with ? placeholder reliably
    const queryWithLimit = `${query} LIMIT ${limit + 1}`;
    
    // Fetch one extra to determine has_next using reader pool
    const [rows] = await trackDatabaseQuery('SELECT', this.tableName, async () => {
      return await this.readerPool.execute<T[]>(queryWithLimit, params);
    }, req);
    
    const has_next = rows.length > limit;
    const data = has_next ? rows.slice(0, limit) : rows;
    
    const next_cursor = has_next && data.length > 0
      ? this.encodeCursor(data[data.length - 1][cursorField])
      : undefined;
    
    const prev_cursor = pagination.cursor
      ? this.encodeCursor(data[0]?.[cursorField])
      : undefined;

    return {
      data,
      has_next,
      has_prev: !!pagination.cursor,
      next_cursor,
      prev_cursor,
    };
  }

  protected encodeCursor(value: string | number): string {
    return Buffer.from(JSON.stringify({ v: value })).toString('base64url');
  }

  protected decodeCursor(cursor: string): string | number | null {
    try {
      const decoded = Buffer.from(cursor, 'base64url').toString('utf-8');
      return JSON.parse(decoded).v;
    } catch {
      return null;
    }
  }

  // Generic CRUD operations
  async findById(id: number | string, req?: FastifyRequest): Promise<T | null> {
    const [rows] = await trackDatabaseQuery('SELECT', this.tableName, async () => {
      return await this.readerPool.execute<T[]>(
        `SELECT * FROM ${this.tableName} WHERE id = ? AND deleted_at IS NULL`,
        [id]
      );
    }, req);
    return rows[0] || null;
  }

  async create(data: Partial<T>, req?: FastifyRequest): Promise<ResultSetHeader> {
    const keys = Object.keys(data);
    const values = Object.values(data).map(v => v === undefined ? null : v);
    const placeholders = keys.map(() => '?').join(', ');
    
    const [result] = await trackDatabaseQuery('INSERT', this.tableName, async () => {
      return await this.writerPool.execute<ResultSetHeader>(
        `INSERT INTO ${this.tableName} (${keys.join(', ')}) VALUES (${placeholders})`,
        values
      );
    }, req);
    
    return result;
  }

  async update(id: number | string, data: Partial<T>, req?: FastifyRequest): Promise<ResultSetHeader> {
    const keys = Object.keys(data);
    const values = Object.values(data);
    const setClause = keys.map(key => `${key} = ?`).join(', ');
    
    const [result] = await trackDatabaseQuery('UPDATE', this.tableName, async () => {
      return await this.writerPool.execute<ResultSetHeader>(
        `UPDATE ${this.tableName} SET ${setClause}, updated_at = NOW() WHERE id = ? AND deleted_at IS NULL`,
        [...values, id]
      );
    }, req);
    
    return result;
  }

  // Soft delete pattern
  async softDelete(id: number | string, req?: FastifyRequest): Promise<ResultSetHeader> {
    const [result] = await trackDatabaseQuery('DELETE_SOFT', this.tableName, async () => {
      return await this.writerPool.execute<ResultSetHeader>(
        `UPDATE ${this.tableName} SET deleted_at = NOW() WHERE id = ? AND deleted_at IS NULL`,
        [id]
      );
    }, req);
    
    return result;
  }

  async hardDelete(id: number | string, req?: FastifyRequest): Promise<ResultSetHeader> {
    const [result] = await trackDatabaseQuery('DELETE_HARD', this.tableName, async () => {
      return await this.writerPool.execute<ResultSetHeader>(
        `DELETE FROM ${this.tableName} WHERE id = ?`,
        [id]
      );
    }, req);
    
    return result;
  }
}
