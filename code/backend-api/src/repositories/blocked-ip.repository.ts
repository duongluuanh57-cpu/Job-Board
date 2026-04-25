import type { Pool, RowDataPacket, ResultSetHeader } from 'mysql2/promise';
import { BaseRepository } from './base.repository.js';

export interface BlockedIpRow extends RowDataPacket {
  id: number;
  ip: string;
  reason: string | null;
  blocked_at: Date;
  expires_at: Date | null;
  is_permanent: boolean;
  blocked_by: string | null;
}

export interface CreateBlockedIpData {
  ip: string;
  reason?: string;
  expires_at?: Date | null;
  is_permanent?: boolean;
  blocked_by?: string;
}

export class BlockedIpRepository extends BaseRepository<BlockedIpRow> {
  constructor(writerPool?: Pool, readerPool?: Pool) {
    super('blocked_ips', writerPool, readerPool);
  }

  /**
   * Check if IP is currently blocked
   */
  async isBlocked(ip: string): Promise<boolean> {
    const [rows] = await this.readerPool.execute<BlockedIpRow[]>(
      `SELECT id FROM ${this.tableName} 
       WHERE ip = ? 
       AND (is_permanent = TRUE OR expires_at IS NULL OR expires_at > NOW())`,
      [ip]
    );
    return rows.length > 0;
  }

  /**
   * Get blocked IP details
   */
  async findByIp(ip: string): Promise<BlockedIpRow | null> {
    const [rows] = await this.readerPool.execute<BlockedIpRow[]>(
      `SELECT * FROM ${this.tableName} WHERE ip = ?`,
      [ip]
    );
    return rows[0] || null;
  }

  /**
   * Block an IP address
   */
  async blockIp(data: CreateBlockedIpData): Promise<number> {
    const { ip, reason, expires_at, is_permanent, blocked_by } = data;
    
    // Check if already blocked
    const existing = await this.findByIp(ip);
    if (existing) {
      // Update existing block
      await this.writerPool.execute(
        `UPDATE ${this.tableName} 
         SET reason = ?, expires_at = ?, is_permanent = ?, blocked_by = ?, blocked_at = NOW()
         WHERE ip = ?`,
        [reason || null, expires_at || null, is_permanent || false, blocked_by || null, ip]
      );
      return existing.id;
    }

    // Insert new block
    const [result] = await this.writerPool.execute<ResultSetHeader>(
      `INSERT INTO ${this.tableName} (ip, reason, expires_at, is_permanent, blocked_by)
       VALUES (?, ?, ?, ?, ?)`,
      [ip, reason || null, expires_at || null, is_permanent || false, blocked_by || null]
    );
    
    return result.insertId;
  }

  /**
   * Unblock an IP address
   */
  async unblockIp(ip: string): Promise<boolean> {
    const [result] = await this.writerPool.execute<ResultSetHeader>(
      `DELETE FROM ${this.tableName} WHERE ip = ?`,
      [ip]
    );
    return result.affectedRows > 0;
  }

  /**
   * Get all blocked IPs
   */
  async listBlocked(): Promise<BlockedIpRow[]> {
    const [rows] = await this.readerPool.execute<BlockedIpRow[]>(
      `SELECT * FROM ${this.tableName} 
       WHERE is_permanent = TRUE OR expires_at IS NULL OR expires_at > NOW()
       ORDER BY blocked_at DESC`
    );
    return rows;
  }

  /**
   * Cleanup expired blocks (run as cron job)
   */
  async cleanupExpired(): Promise<number> {
    const [result] = await this.writerPool.execute<ResultSetHeader>(
      `DELETE FROM ${this.tableName} 
       WHERE is_permanent = FALSE 
       AND expires_at IS NOT NULL 
       AND expires_at < NOW()`
    );
    return result.affectedRows;
  }
}
