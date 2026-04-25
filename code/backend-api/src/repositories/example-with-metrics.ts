/**
 * Example: Repository with Metrics Tracking
 * 
 * This file demonstrates how to integrate Prometheus metrics
 * into your repository layer for database operation monitoring.
 */

import type { RowDataPacket, ResultSetHeader } from 'mysql2/promise';
import { BaseRepository } from './base.repository.js';
import { trackDatabaseQuery, updateDatabaseConnections } from '../utils/metrics-helpers.js';

interface ExampleUser extends RowDataPacket {
  id: number;
  email: string;
  name: string;
  created_at: Date;
  updated_at: Date;
  deleted_at: Date | null;
}

export class UserRepositoryWithMetrics extends BaseRepository<ExampleUser> {
  constructor() {
    super('users');
  }

  /**
   * Example 1: Track SELECT query
   */
  async findByEmail(email: string): Promise<ExampleUser | null> {
    return trackDatabaseQuery('SELECT', 'users', async () => {
      const [rows] = await this.readerPool.execute<ExampleUser[]>(
        'SELECT * FROM users WHERE email = ? AND deleted_at IS NULL',
        [email]
      );
      return rows[0] || null;
    });
  }

  /**
   * Example 2: Track INSERT query
   */
  async createUser(data: Partial<ExampleUser>): Promise<number> {
    return trackDatabaseQuery('INSERT', 'users', async () => {
      const result = await this.create(data);
      return result.insertId;
    });
  }

  /**
   * Example 3: Track UPDATE query
   */
  async updateUser(id: number, data: Partial<ExampleUser>): Promise<boolean> {
    return trackDatabaseQuery('UPDATE', 'users', async () => {
      const result = await this.update(id, data);
      return result.affectedRows > 0;
    });
  }

  /**
   * Example 4: Track DELETE query
   */
  async deleteUser(id: number): Promise<boolean> {
    return trackDatabaseQuery('DELETE', 'users', async () => {
      const result = await this.softDelete(id);
      return result.affectedRows > 0;
    });
  }

  /**
   * Example 5: Track complex query with JOIN
   */
  async findUsersWithJobs(userId: number): Promise<RowDataPacket[]> {
    return trackDatabaseQuery('SELECT_JOIN', 'users', async () => {
      const [rows] = await this.readerPool.execute<RowDataPacket[]>(
        `SELECT u.*, j.title as job_title, j.company_id
         FROM users u
         LEFT JOIN applications a ON u.id = a.user_id
         LEFT JOIN jobs j ON a.job_id = j.id
         WHERE u.id = ? AND u.deleted_at IS NULL`,
        [userId]
      );
      return rows;
    });
  }

  /**
   * Example 6: Track transaction
   */
  async createUserWithProfile(userData: { email: string; name: string }, profileData: { bio: string; avatar: string }): Promise<number> {
    return trackDatabaseQuery('TRANSACTION', 'users', async () => {
      const connection = await this.writerPool.getConnection();
      
      try {
        await connection.beginTransaction();

        // Insert user
        const [userResult] = await connection.execute<ResultSetHeader>(
          'INSERT INTO users (email, name) VALUES (?, ?)',
          [userData.email, userData.name]
        );
        const userId = userResult.insertId;

        // Insert profile
        await connection.execute(
          'INSERT INTO user_profiles (user_id, bio, avatar) VALUES (?, ?, ?)',
          [userId, profileData.bio, profileData.avatar]
        );

        await connection.commit();
        return userId;
      } catch (error) {
        await connection.rollback();
        throw error;
      } finally {
        connection.release();
      }
    });
  }

  /**
   * Example 7: Update connection pool metrics
   */
  async updatePoolMetrics(): Promise<void> {
    // Get active connections from pool
    const poolInfo = (this.writerPool as unknown as { pool: { _allConnections?: unknown[] } }).pool;
    const activeConnections = poolInfo._allConnections?.length || 0;
    
    updateDatabaseConnections(activeConnections);
  }

  /**
   * Example 8: Track batch operations
   */
  async batchUpdateUsers(updates: Array<{ id: number; data: Partial<ExampleUser> }>): Promise<number> {
    return trackDatabaseQuery('BATCH_UPDATE', 'users', async () => {
      const connection = await this.writerPool.getConnection();
      let updatedCount = 0;

      try {
        await connection.beginTransaction();

        for (const { id, data } of updates) {
          const keys = Object.keys(data);
          const values = Object.values(data);
          const setClause = keys.map(key => `${key} = ?`).join(', ');

          const [result] = await connection.execute<ResultSetHeader>(
            `UPDATE users SET ${setClause}, updated_at = NOW() WHERE id = ?`,
            [...values, id]
          );

          updatedCount += result.affectedRows;
        }

        await connection.commit();
        return updatedCount;
      } catch (error) {
        await connection.rollback();
        throw error;
      } finally {
        connection.release();
      }
    });
  }
}

/**
 * Usage in Service Layer:
 * 
 * import { UserRepositoryWithMetrics } from '../repositories/example-with-metrics.js';
 * 
 * const userRepo = new UserRepositoryWithMetrics();
 * 
 * // All database operations are automatically tracked
 * const user = await userRepo.findByEmail('user@example.com');
 * const userId = await userRepo.createUser({ email: 'new@example.com', name: 'New User' });
 * 
 * // Update pool metrics periodically (e.g., in a cron job)
 * setInterval(() => {
 *   userRepo.updatePoolMetrics();
 * }, 30000); // Every 30 seconds
 */

/**
 * Metrics Generated:
 * 
 * database_query_duration_seconds_bucket{operation="SELECT",table="users",le="0.001"} 45
 * database_query_duration_seconds_bucket{operation="SELECT",table="users",le="0.005"} 120
 * database_query_duration_seconds_bucket{operation="INSERT",table="users",le="0.01"} 30
 * database_query_duration_seconds_sum{operation="SELECT",table="users"} 2.5
 * database_query_duration_seconds_count{operation="SELECT",table="users"} 150
 * 
 * database_connections_active 5
 */

/**
 * PromQL Queries for these metrics:
 * 
 * # Average query duration by operation
 * rate(database_query_duration_seconds_sum[5m]) / 
 * rate(database_query_duration_seconds_count[5m])
 * 
 * # 95th percentile query latency
 * histogram_quantile(0.95,
 *   sum(rate(database_query_duration_seconds_bucket[5m])) by (le, operation)
 * )
 * 
 * # Queries per second by table
 * sum(rate(database_query_duration_seconds_count[5m])) by (table)
 * 
 * # Slow queries (> 100ms)
 * sum(rate(database_query_duration_seconds_bucket{le="0.1"}[5m])) by (operation, table)
 */
