/**
 * IP Blocker Middleware
 * Block suspicious IPs or IPs that have been flagged
 * Now with database persistence
 */

import type { FastifyRequest, FastifyReply } from 'fastify';
import { AppError } from '../utils/errors.js';
import { BlockedIpRepository } from '../repositories/blocked-ip.repository.js';

// In-memory cache for performance (synced with DB)
const blockedIPsCache = new Set<string>();

// Track failed login attempts per IP (in-memory)
const failedAttempts = new Map<string, { count: number; firstAttempt: number }>();

const MAX_FAILED_ATTEMPTS = 5;
const BLOCK_DURATION = 15 * 60 * 1000; // 15 minutes
const ATTEMPT_WINDOW = 5 * 60 * 1000; // 5 minutes

// Repository instance
const blockedIpRepo = new BlockedIpRepository();

/**
 * Initialize blocked IPs cache from database
 */
export async function initializeBlockedIPsCache(): Promise<void> {
  try {
    const blockedIps = await blockedIpRepo.listBlocked();
    blockedIPsCache.clear();
    blockedIps.forEach(row => blockedIPsCache.add(row.ip));
    console.info(`[IP Blocker] Loaded ${blockedIps.length} blocked IPs from database`);
  } catch (error) {
    console.error('[IP Blocker] Failed to load blocked IPs from database:', error);
  }
}

/**
 * Get client IP from request
 */
function getClientIP(request: FastifyRequest): string {
  // Check X-Forwarded-For header (if behind proxy)
  const forwarded = request.headers['x-forwarded-for'];
  if (forwarded) {
    const ips = Array.isArray(forwarded) ? forwarded[0] : forwarded;
    return ips.split(',')[0].trim();
  }
  
  // Check X-Real-IP header
  const realIP = request.headers['x-real-ip'];
  if (realIP) {
    return Array.isArray(realIP) ? realIP[0] : realIP;
  }
  
  // Fallback to socket IP
  return request.ip;
}

/**
 * Check if IP is blocked (checks cache first, then DB)
 */
export async function isIPBlocked(ip: string): Promise<boolean> {
  // Check cache first
  if (blockedIPsCache.has(ip)) {
    return true;
  }
  
  // Check database (in case cache is stale)
  try {
    const isBlocked = await blockedIpRepo.isBlocked(ip);
    if (isBlocked) {
      blockedIPsCache.add(ip); // Update cache
    }
    return isBlocked;
  } catch (error) {
    console.error('[IP Blocker] Error checking IP in database:', error);
    return false; // Fail open to avoid blocking legitimate users
  }
}

/**
 * Block IP permanently
 */
export async function blockIP(ip: string, reason?: string, blockedBy?: string): Promise<void> {
  try {
    await blockedIpRepo.blockIp({
      ip,
      reason,
      is_permanent: true,
      blocked_by: blockedBy || 'system',
    });
    blockedIPsCache.add(ip);
    console.warn(`[IP Blocker] Permanently blocked IP: ${ip} (reason: ${reason || 'N/A'})`);
  } catch (error) {
    console.error('[IP Blocker] Error blocking IP:', error);
    throw error;
  }
}

/**
 * Block IP temporarily
 */
export async function blockIPTemporarily(ip: string, duration: number = BLOCK_DURATION, reason?: string): Promise<void> {
  try {
    const expiresAt = new Date(Date.now() + duration);
    await blockedIpRepo.blockIp({
      ip,
      reason: reason || 'Too many failed login attempts',
      expires_at: expiresAt,
      is_permanent: false,
      blocked_by: 'system',
    });
    blockedIPsCache.add(ip);
    console.warn(`[IP Blocker] Temporarily blocked IP: ${ip} until ${expiresAt.toISOString()}`);
  } catch (error) {
    console.error('[IP Blocker] Error temporarily blocking IP:', error);
    throw error;
  }
}

/**
 * Unblock IP
 */
export async function unblockIP(ip: string): Promise<boolean> {
  try {
    const success = await blockedIpRepo.unblockIp(ip);
    if (success) {
      blockedIPsCache.delete(ip);
      failedAttempts.delete(ip);
      console.info(`[IP Blocker] Unblocked IP: ${ip}`);
    }
    return success;
  } catch (error) {
    console.error('[IP Blocker] Error unblocking IP:', error);
    throw error;
  }
}

/**
 * Record failed login attempt
 */
export async function recordFailedAttempt(ip: string): Promise<void> {
  const now = Date.now();
  const record = failedAttempts.get(ip);
  
  if (!record) {
    // First failed attempt
    failedAttempts.set(ip, { count: 1, firstAttempt: now });
    return;
  }
  
  // Check if attempts are within the time window
  if (now - record.firstAttempt > ATTEMPT_WINDOW) {
    // Reset counter if outside window
    failedAttempts.set(ip, { count: 1, firstAttempt: now });
    return;
  }
  
  // Increment counter
  record.count++;
  
  // Block if exceeded max attempts
  if (record.count >= MAX_FAILED_ATTEMPTS) {
    await blockIPTemporarily(ip);
    console.warn(`[IP Blocker] IP ${ip} blocked after ${record.count} failed attempts`);
  }
}

/**
 * Clear failed attempts for IP (on successful login)
 */
export function clearFailedAttempts(ip: string): void {
  failedAttempts.delete(ip);
}

/**
 * Get blocked IPs list (for admin)
 */
export async function getBlockedIPs(): Promise<Array<{
  ip: string;
  reason: string | null;
  blocked_at: Date;
  expires_at: Date | null;
  is_permanent: boolean;
  blocked_by: string | null;
}>> {
  try {
    return await blockedIpRepo.listBlocked();
  } catch (error) {
    console.error('[IP Blocker] Error getting blocked IPs:', error);
    return [];
  }
}

/**
 * Middleware to check if IP is blocked
 */
export async function ipBlockerMiddleware(
  request: FastifyRequest,
  _reply: FastifyReply
): Promise<void> {
  const ip = getClientIP(request);
  
  if (await isIPBlocked(ip)) {
    console.warn(`[IP Blocker] Blocked request from IP: ${ip}`);
    
    throw new AppError(
      403,
      'Yêu cầu không hợp lệ. Vui lòng liên hệ quản trị viên.',
      'IP_BLOCKED'
    );
  }
}

/**
 * Hook to record failed login attempts
 * Call this in login route when authentication fails
 */
export function handleFailedLogin(request: FastifyRequest): void {
  const ip = getClientIP(request);
  recordFailedAttempt(ip).catch(err => {
    console.error('[IP Blocker] Error recording failed attempt:', err);
  });
}

/**
 * Hook to clear failed attempts on successful login
 */
export function handleSuccessfulLogin(request: FastifyRequest): void {
  const ip = getClientIP(request);
  clearFailedAttempts(ip);
}

