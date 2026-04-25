import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import { BlockedIpRepository } from '../../../src/repositories/blocked-ip.repository.js';
import { setupTestDb, cleanupTestDb, getTestDb } from '../../helpers/test-db.js';

describe('BlockedIpRepository', () => {
  let repository: BlockedIpRepository;

  beforeAll(async () => {
    await setupTestDb();
    const pool = getTestDb();
    repository = new BlockedIpRepository(pool);
  });

  afterAll(async () => {
    await cleanupTestDb();
  });

  beforeEach(async () => {
    const pool = getTestDb();
    await pool.execute('DELETE FROM blocked_ips WHERE ip LIKE ?', ['192.168.%']);
  });

  describe('isBlocked', () => {
    it('should return true for blocked IP', async () => {
      await repository.blockIp({
        ip: '192.168.1.100',
        reason: 'Test block',
        is_permanent: true
      });

      const blocked = await repository.isBlocked('192.168.1.100');
      expect(blocked).toBe(true);
    });

    it('should return false for non-blocked IP', async () => {
      const blocked = await repository.isBlocked('192.168.1.200');
      expect(blocked).toBe(false);
    });

    it('should return false for expired temporary block', async () => {
      const expiredDate = new Date(Date.now() - 1000); // 1 second ago
      
      await repository.blockIp({
        ip: '192.168.1.101',
        reason: 'Temporary block',
        expires_at: expiredDate,
        is_permanent: false
      });

      const blocked = await repository.isBlocked('192.168.1.101');
      expect(blocked).toBe(false);
    });

    it('should return true for non-expired temporary block', async () => {
      const futureDate = new Date(Date.now() + 60 * 60 * 1000); // 1 hour from now
      
      await repository.blockIp({
        ip: '192.168.1.102',
        reason: 'Temporary block',
        expires_at: futureDate,
        is_permanent: false
      });

      const blocked = await repository.isBlocked('192.168.1.102');
      expect(blocked).toBe(true);
    });

    it('should return true for permanent block', async () => {
      await repository.blockIp({
        ip: '192.168.1.103',
        reason: 'Permanent block',
        is_permanent: true
      });

      const blocked = await repository.isBlocked('192.168.1.103');
      expect(blocked).toBe(true);
    });
  });

  describe('findByIp', () => {
    it('should find blocked IP details', async () => {
      await repository.blockIp({
        ip: '192.168.1.104',
        reason: 'Suspicious activity',
        is_permanent: true,
        blocked_by: 'admin@example.com'
      });

      const blockedIp = await repository.findByIp('192.168.1.104');
      
      expect(blockedIp).toBeDefined();
      expect(blockedIp?.ip).toBe('192.168.1.104');
      expect(blockedIp?.reason).toBe('Suspicious activity');
      expect(blockedIp?.is_permanent).toBe(true);
      expect(blockedIp?.blocked_by).toBe('admin@example.com');
    });

    it('should return null for non-existent IP', async () => {
      const blockedIp = await repository.findByIp('192.168.1.999');
      expect(blockedIp).toBeNull();
    });
  });

  describe('blockIp', () => {
    it('should block new IP address', async () => {
      const id = await repository.blockIp({
        ip: '192.168.1.105',
        reason: 'Brute force attempt',
        is_permanent: false,
        expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 hours
      });

      expect(id).toBeGreaterThan(0);

      const blocked = await repository.isBlocked('192.168.1.105');
      expect(blocked).toBe(true);
    });

    it('should update existing blocked IP', async () => {
      // First block
      await repository.blockIp({
        ip: '192.168.1.106',
        reason: 'First offense',
        is_permanent: false
      });

      // Update block
      const id = await repository.blockIp({
        ip: '192.168.1.106',
        reason: 'Second offense - permanent',
        is_permanent: true
      });

      const blockedIp = await repository.findByIp('192.168.1.106');
      expect(blockedIp?.reason).toBe('Second offense - permanent');
      expect(blockedIp?.is_permanent).toBe(true);
    });

    it('should handle block without reason', async () => {
      const id = await repository.blockIp({
        ip: '192.168.1.107',
        is_permanent: true
      });

      expect(id).toBeGreaterThan(0);

      const blockedIp = await repository.findByIp('192.168.1.107');
      expect(blockedIp?.reason).toBeNull();
    });

    it('should handle block with expiration', async () => {
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
      
      await repository.blockIp({
        ip: '192.168.1.108',
        reason: 'Temporary ban',
        expires_at: expiresAt,
        is_permanent: false
      });

      const blockedIp = await repository.findByIp('192.168.1.108');
      expect(blockedIp?.expires_at).toBeDefined();
      expect(blockedIp?.is_permanent).toBe(false);
    });
  });

  describe('unblockIp', () => {
    it('should unblock IP address', async () => {
      await repository.blockIp({
        ip: '192.168.1.109',
        reason: 'Test block',
        is_permanent: true
      });

      const unblocked = await repository.unblockIp('192.168.1.109');
      expect(unblocked).toBe(true);

      const blocked = await repository.isBlocked('192.168.1.109');
      expect(blocked).toBe(false);
    });

    it('should return false when unblocking non-existent IP', async () => {
      const unblocked = await repository.unblockIp('192.168.1.999');
      expect(unblocked).toBe(false);
    });

    it('should completely remove IP from database', async () => {
      await repository.blockIp({
        ip: '192.168.1.110',
        reason: 'Test block',
        is_permanent: true
      });

      await repository.unblockIp('192.168.1.110');

      const blockedIp = await repository.findByIp('192.168.1.110');
      expect(blockedIp).toBeNull();
    });
  });

  describe('listBlocked', () => {
    beforeEach(async () => {
      // Create permanent block
      await repository.blockIp({
        ip: '192.168.1.111',
        reason: 'Permanent block',
        is_permanent: true
      });

      // Create active temporary block
      await repository.blockIp({
        ip: '192.168.1.112',
        reason: 'Active temporary',
        expires_at: new Date(Date.now() + 60 * 60 * 1000),
        is_permanent: false
      });

      // Create expired temporary block
      await repository.blockIp({
        ip: '192.168.1.113',
        reason: 'Expired temporary',
        expires_at: new Date(Date.now() - 1000),
        is_permanent: false
      });
    });

    it('should list all active blocked IPs', async () => {
      const blocked = await repository.listBlocked();
      
      const testIps = blocked.filter(b => b.ip.startsWith('192.168.1.'));
      expect(testIps.length).toBeGreaterThanOrEqual(2);
      
      const ips = testIps.map(b => b.ip);
      expect(ips).toContain('192.168.1.111'); // Permanent
      expect(ips).toContain('192.168.1.112'); // Active temporary
      expect(ips).not.toContain('192.168.1.113'); // Expired
    });

    it('should include block details', async () => {
      const blocked = await repository.listBlocked();
      
      const testBlock = blocked.find(b => b.ip === '192.168.1.111');
      expect(testBlock).toBeDefined();
      expect(testBlock?.reason).toBe('Permanent block');
      expect(testBlock?.is_permanent).toBe(true);
      expect(testBlock?.blocked_at).toBeInstanceOf(Date);
    });

    it('should order by blocked_at DESC', async () => {
      const blocked = await repository.listBlocked();
      
      const testBlocks = blocked.filter(b => b.ip.startsWith('192.168.1.'));
      
      if (testBlocks.length >= 2) {
        const dates = testBlocks.map(b => new Date(b.blocked_at).getTime());
        const sortedDates = [...dates].sort((a, b) => b - a);
        expect(dates).toEqual(sortedDates);
      }
    });
  });

  describe('cleanupExpired', () => {
    it('should remove expired temporary blocks', async () => {
      // Create expired blocks
      const expiredDate = new Date(Date.now() - 1000);
      
      await repository.blockIp({
        ip: '192.168.1.114',
        reason: 'Expired 1',
        expires_at: expiredDate,
        is_permanent: false
      });

      await repository.blockIp({
        ip: '192.168.1.115',
        reason: 'Expired 2',
        expires_at: expiredDate,
        is_permanent: false
      });

      // Create active block
      await repository.blockIp({
        ip: '192.168.1.116',
        reason: 'Active',
        expires_at: new Date(Date.now() + 60 * 60 * 1000),
        is_permanent: false
      });

      // Cleanup
      const cleanedCount = await repository.cleanupExpired();
      expect(cleanedCount).toBeGreaterThanOrEqual(2);

      // Verify expired blocks removed
      const expired1 = await repository.findByIp('192.168.1.114');
      const expired2 = await repository.findByIp('192.168.1.115');
      expect(expired1).toBeNull();
      expect(expired2).toBeNull();

      // Verify active block still exists
      const active = await repository.findByIp('192.168.1.116');
      expect(active).toBeDefined();
    });

    it('should not remove permanent blocks', async () => {
      await repository.blockIp({
        ip: '192.168.1.117',
        reason: 'Permanent',
        is_permanent: true
      });

      await repository.cleanupExpired();

      const permanent = await repository.findByIp('192.168.1.117');
      expect(permanent).toBeDefined();
    });

    it('should not remove temporary blocks without expiration', async () => {
      await repository.blockIp({
        ip: '192.168.1.118',
        reason: 'No expiration',
        is_permanent: false
      });

      await repository.cleanupExpired();

      const noExpiration = await repository.findByIp('192.168.1.118');
      expect(noExpiration).toBeDefined();
    });

    it('should return count of cleaned records', async () => {
      const expiredDate = new Date(Date.now() - 1000);
      
      await repository.blockIp({
        ip: '192.168.1.119',
        expires_at: expiredDate,
        is_permanent: false
      });

      await repository.blockIp({
        ip: '192.168.1.120',
        expires_at: expiredDate,
        is_permanent: false
      });

      const count = await repository.cleanupExpired();
      expect(count).toBeGreaterThanOrEqual(2);
    });
  });

  describe('edge cases', () => {
    it('should handle IPv6 addresses', async () => {
      const ipv6 = '2001:0db8:85a3:0000:0000:8a2e:0370:7334';
      
      await repository.blockIp({
        ip: ipv6,
        reason: 'IPv6 test',
        is_permanent: true
      });

      const blocked = await repository.isBlocked(ipv6);
      expect(blocked).toBe(true);
    });

    it('should handle special characters in reason', async () => {
      await repository.blockIp({
        ip: '192.168.1.121',
        reason: "SQL injection attempt: ' OR '1'='1",
        is_permanent: true
      });

      const blockedIp = await repository.findByIp('192.168.1.121');
      expect(blockedIp?.reason).toBe("SQL injection attempt: ' OR '1'='1");
    });

    it('should handle very long reasons', async () => {
      const longReason = 'A'.repeat(500);
      
      await repository.blockIp({
        ip: '192.168.1.122',
        reason: longReason,
        is_permanent: true
      });

      const blockedIp = await repository.findByIp('192.168.1.122');
      expect(blockedIp?.reason).toBeDefined();
    });
  });
});
