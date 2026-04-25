/**
 * WebSocket Manager Unit Tests
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { WebSocketManager } from '../../../src/services/websocket.manager.js';
import type { Notification } from '../../../src/types/notification.js';

// Mock WebSocket
const mockWebSocket = {
  readyState: 1, // OPEN
  OPEN: 1,
  send: vi.fn(),
  close: vi.fn(),
  terminate: vi.fn(),
  ping: vi.fn(),
  on: vi.fn(),
  userId: undefined,
  isAlive: true,
};

describe('WebSocketManager Unit Tests', () => {
  let wsManager: WebSocketManager;

  beforeEach(() => {
    vi.clearAllMocks();
    wsManager = new WebSocketManager();
  });

  afterEach(() => {
    wsManager.shutdown();
  });

  describe('register', () => {
    it('should register WebSocket connection for user', () => {
      const ws = { ...mockWebSocket };
      
      wsManager.register(1, ws as any);

      expect(ws.userId).toBe(1);
      expect(ws.isAlive).toBe(true);
      expect(ws.on).toHaveBeenCalledWith('pong', expect.any(Function));
      expect(ws.on).toHaveBeenCalledWith('close', expect.any(Function));
      expect(ws.on).toHaveBeenCalledWith('error', expect.any(Function));
      expect(wsManager.getConnectionCount()).toBe(1);
      expect(wsManager.getUserCount()).toBe(1);
    });

    it('should handle multiple connections for same user', () => {
      const ws1 = { ...mockWebSocket };
      const ws2 = { ...mockWebSocket };
      
      wsManager.register(1, ws1 as any);
      wsManager.register(1, ws2 as any);

      expect(wsManager.getConnectionCount()).toBe(2);
      expect(wsManager.getUserCount()).toBe(1);
      expect(wsManager.getUserConnectionCount(1)).toBe(2);
    });

    it('should handle connections for different users', () => {
      const ws1 = { ...mockWebSocket };
      const ws2 = { ...mockWebSocket };
      
      wsManager.register(1, ws1 as any);
      wsManager.register(2, ws2 as any);

      expect(wsManager.getConnectionCount()).toBe(2);
      expect(wsManager.getUserCount()).toBe(2);
      expect(wsManager.getUserConnectionCount(1)).toBe(1);
      expect(wsManager.getUserConnectionCount(2)).toBe(1);
    });
  });

  describe('unregister', () => {
    it('should unregister WebSocket connection', () => {
      const ws = { ...mockWebSocket };
      
      wsManager.register(1, ws as any);
      expect(wsManager.getConnectionCount()).toBe(1);

      wsManager.unregister(1, ws as any);
      expect(wsManager.getConnectionCount()).toBe(0);
      expect(wsManager.getUserCount()).toBe(0);
    });

    it('should handle unregistering one of multiple connections', () => {
      const ws1 = { ...mockWebSocket };
      const ws2 = { ...mockWebSocket };
      
      wsManager.register(1, ws1 as any);
      wsManager.register(1, ws2 as any);
      expect(wsManager.getConnectionCount()).toBe(2);

      wsManager.unregister(1, ws1 as any);
      expect(wsManager.getConnectionCount()).toBe(1);
      expect(wsManager.getUserCount()).toBe(1);
    });
  });

  describe('sendToUser', () => {
    it('should send message to user connections', () => {
      const ws1 = { ...mockWebSocket };
      const ws2 = { ...mockWebSocket };
      
      wsManager.register(1, ws1 as any);
      wsManager.register(1, ws2 as any);

      const message = {
        type: 'notification' as const,
        payload: { test: 'data' },
      };

      wsManager.sendToUser(1, message);

      expect(ws1.send).toHaveBeenCalledWith(
        expect.stringContaining('"type":"notification"')
      );
      expect(ws2.send).toHaveBeenCalledWith(
        expect.stringContaining('"type":"notification"')
      );
    });

    it('should not send to closed connections', () => {
      const ws = { 
        ...mockWebSocket, 
        readyState: 3, // CLOSED
      };
      
      wsManager.register(1, ws as any);

      const message = {
        type: 'notification' as const,
        payload: { test: 'data' },
      };

      wsManager.sendToUser(1, message);

      expect(ws.send).not.toHaveBeenCalled();
    });

    it('should handle user with no connections', () => {
      const message = {
        type: 'notification' as const,
        payload: { test: 'data' },
      };

      // Should not throw error
      expect(() => {
        wsManager.sendToUser(999, message);
      }).not.toThrow();
    });
  });

  describe('sendNotification', () => {
    it('should send notification to user', () => {
      const ws = { ...mockWebSocket };
      wsManager.register(1, ws as any);

      const notification: Notification = {
        id: 1,
        user_id: 1,
        type: 'job_alert',
        title: 'New Job',
        message: 'A new job is available',
        data: null,
        is_read: false,
        read_at: null,
        created_at: new Date(),
        updated_at: new Date(),
      };

      wsManager.sendNotification(1, notification);

      expect(ws.send).toHaveBeenCalledWith(
        expect.stringContaining('"type":"notification"')
      );
    });
  });

  describe('broadcast', () => {
    it('should broadcast message to all connections', () => {
      const ws1 = { ...mockWebSocket };
      const ws2 = { ...mockWebSocket };
      const ws3 = { ...mockWebSocket };
      
      wsManager.register(1, ws1 as any);
      wsManager.register(2, ws2 as any);
      wsManager.register(2, ws3 as any);

      const message = {
        type: 'system' as const,
        payload: { message: 'System update' },
      };

      wsManager.broadcast(message);

      expect(ws1.send).toHaveBeenCalledWith(
        expect.stringContaining('"type":"system"')
      );
      expect(ws2.send).toHaveBeenCalledWith(
        expect.stringContaining('"type":"system"')
      );
      expect(ws3.send).toHaveBeenCalledWith(
        expect.stringContaining('"type":"system"')
      );
    });
  });

  describe('isUserConnected', () => {
    it('should return true if user has connections', () => {
      const ws = { ...mockWebSocket };
      wsManager.register(1, ws as any);

      expect(wsManager.isUserConnected(1)).toBe(true);
      expect(wsManager.isUserConnected(2)).toBe(false);
    });

    it('should return false after unregistering all connections', () => {
      const ws = { ...mockWebSocket };
      wsManager.register(1, ws as any);
      
      expect(wsManager.isUserConnected(1)).toBe(true);
      
      wsManager.unregister(1, ws as any);
      expect(wsManager.isUserConnected(1)).toBe(false);
    });
  });

  describe('connection counts', () => {
    it('should track connection counts correctly', () => {
      expect(wsManager.getConnectionCount()).toBe(0);
      expect(wsManager.getUserCount()).toBe(0);

      const ws1 = { ...mockWebSocket };
      const ws2 = { ...mockWebSocket };
      const ws3 = { ...mockWebSocket };
      
      wsManager.register(1, ws1 as any);
      expect(wsManager.getConnectionCount()).toBe(1);
      expect(wsManager.getUserCount()).toBe(1);

      wsManager.register(1, ws2 as any);
      expect(wsManager.getConnectionCount()).toBe(2);
      expect(wsManager.getUserCount()).toBe(1);

      wsManager.register(2, ws3 as any);
      expect(wsManager.getConnectionCount()).toBe(3);
      expect(wsManager.getUserCount()).toBe(2);

      expect(wsManager.getUserConnectionCount(1)).toBe(2);
      expect(wsManager.getUserConnectionCount(2)).toBe(1);
      expect(wsManager.getUserConnectionCount(3)).toBe(0);
    });
  });

  describe('shutdown', () => {
    it('should close all connections and clear state', () => {
      const ws1 = { ...mockWebSocket };
      const ws2 = { ...mockWebSocket };
      
      wsManager.register(1, ws1 as any);
      wsManager.register(2, ws2 as any);

      expect(wsManager.getConnectionCount()).toBe(2);

      wsManager.shutdown();

      expect(ws1.close).toHaveBeenCalledWith(1000, 'Server shutdown');
      expect(ws2.close).toHaveBeenCalledWith(1000, 'Server shutdown');
      expect(wsManager.getConnectionCount()).toBe(0);
      expect(wsManager.getUserCount()).toBe(0);
    });
  });
});