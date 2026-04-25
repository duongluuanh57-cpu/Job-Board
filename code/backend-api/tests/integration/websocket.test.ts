/**
 * WebSocket Integration Tests
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import WebSocket from 'ws';
import { buildTestApp } from '../helpers/test-app.js';
import { setupTestDb, cleanupTestDb } from '../helpers/test-db.js';
import { createTestUser, generateAuthToken } from '../helpers/auth-helper.js';
import { registerWebSocket } from '../../src/plugins/websocket.js';
import { notificationService } from '../../src/services/notification.service.js';
import type { FastifyInstance } from 'fastify';
import type { WSMessage } from '../../src/types/notification.js';

function openWebSocket(url: string): Promise<WebSocket> {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url);

    const handleOpen = () => {
      ws.off('error', handleError);
      resolve(ws);
    };

    const handleError = (error: Error) => {
      ws.off('open', handleOpen);
      reject(error);
    };

    ws.once('open', handleOpen);
    ws.once('error', handleError);
  });
}

function connectAndWaitForWelcome(url: string): Promise<{ ws: WebSocket; message: WSMessage }> {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url);

    const handleMessage = (data: WebSocket.RawData) => {
      const message: WSMessage = JSON.parse(data.toString());
      if (message.type !== 'system') {
        return;
      }

      cleanup();
      resolve({ ws, message });
    };

    const handleError = (error: Error) => {
      cleanup();
      reject(error);
    };

    const cleanup = () => {
      ws.off('message', handleMessage);
      ws.off('error', handleError);
    };

    ws.on('message', handleMessage);
    ws.once('error', handleError);
  });
}

function waitForMessage(ws: WebSocket, predicate: (message: WSMessage) => boolean): Promise<WSMessage> {
  return new Promise((resolve, reject) => {
    const handleMessage = (data: WebSocket.RawData) => {
      const message: WSMessage = JSON.parse(data.toString());
      if (!predicate(message)) {
        return;
      }

      cleanup();
      resolve(message);
    };

    const handleError = (error: Error) => {
      cleanup();
      reject(error);
    };

    const cleanup = () => {
      ws.off('message', handleMessage);
      ws.off('error', handleError);
    };

    ws.on('message', handleMessage);
    ws.once('error', handleError);
  });
}

function closeWebSocket(ws: WebSocket): Promise<void> {
  if (ws.readyState === WebSocket.CLOSED) {
    return Promise.resolve();
  }

  return new Promise((resolve) => {
    const finish = () => resolve();

    ws.once('close', finish);

    if (ws.readyState === WebSocket.CONNECTING || ws.readyState === WebSocket.OPEN) {
      ws.close();
      return;
    }

    resolve();
  });
}

async function expectRejectedConnection(url: string, expectedReason: string): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const ws = new WebSocket(url);
    let opened = false;
    let sawError = false;

    const timer = setTimeout(() => {
      cleanup();
      try {
        ws.terminate();
      } catch {
        // Ignore cleanup failures in tests
      }
      reject(new Error('Timed out waiting for rejected WebSocket connection'));
    }, 3000);

    const cleanup = () => {
      clearTimeout(timer);
      ws.off('open', handleOpen);
      ws.off('close', handleClose);
      ws.off('error', handleError);
    };

    const handleOpen = () => {
      opened = true;
    };

    const handleClose = (code: number, reason: Buffer) => {
      cleanup();
      try {
        if (code === 4001) {
          expect(reason.toString()).toContain(expectedReason);
        } else {
          expect(opened).toBe(false);
          expect(code).toBe(1006);
          expect(sawError).toBe(true);
        }

        resolve();
      } catch (error) {
        reject(error);
      }
    };

    const handleError = () => {
      sawError = true;
    };

    ws.once('open', handleOpen);
    ws.once('close', handleClose);
    ws.on('error', handleError);
  });
}

describe('WebSocket Integration Tests', () => {
  let app: FastifyInstance;
  let userToken: string;
  let userId: number;
  let wsUrl: string;

  beforeEach(async () => {
    await setupTestDb();

    app = await buildTestApp();
    await registerWebSocket(app);

    const user = await createTestUser({ role: 'user' });
    userId = user.id;
    userToken = generateAuthToken(user);

    await app.listen({ port: 0, host: '127.0.0.1' });
    const address = app.server.address();
    const port = typeof address === 'object' && address ? address.port : 3000;
    wsUrl = `ws://127.0.0.1:${port}/ws`;
  });

  afterEach(async () => {
    await app.close();
    await cleanupTestDb();
  });

  describe('WebSocket Connection', () => {
    it('should connect with valid token', async () => {
      const ws = await openWebSocket(`${wsUrl}?token=${userToken}`);

      expect(ws.readyState).toBe(WebSocket.OPEN);

      await closeWebSocket(ws);
    });

    it('should reject connection without token', async () => {
      await expectRejectedConnection(wsUrl, 'Authentication required');
    });

    it('should reject connection with invalid token', async () => {
      await expectRejectedConnection(`${wsUrl}?token=invalid_token`, 'Invalid token');
    });

    it('should receive welcome message on connection', async () => {
      const { ws, message } = await connectAndWaitForWelcome(`${wsUrl}?token=${userToken}`);

      expect(message.type).toBe('system');
      expect(message.payload?.message).toBe('Connected successfully');
      expect(message.timestamp).toBeTypeOf('number');

      await closeWebSocket(ws);
    });
  });

  describe('Message Handling', () => {
    it('should handle ping-pong', async () => {
      const { ws } = await connectAndWaitForWelcome(`${wsUrl}?token=${userToken}`);
      ws.send(JSON.stringify({ type: 'ping' }));

      const message = await waitForMessage(ws, candidate => candidate.type === 'pong');

      expect(message.timestamp).toBeTypeOf('number');

      await closeWebSocket(ws);
    });

    it('should handle unknown message type', async () => {
      const { ws } = await connectAndWaitForWelcome(`${wsUrl}?token=${userToken}`);
      ws.send(JSON.stringify({ type: 'unknown_type' }));

      const message = await waitForMessage(ws, candidate => candidate.type === 'error');

      expect(message.payload?.code).toBe('UNKNOWN_MESSAGE_TYPE');
      expect(String(message.payload?.message)).toContain('Unknown message type');

      await closeWebSocket(ws);
    });

    it('should handle invalid JSON', async () => {
      const { ws } = await connectAndWaitForWelcome(`${wsUrl}?token=${userToken}`);
      ws.send('invalid json');

      const message = await waitForMessage(ws, candidate => candidate.type === 'error');

      expect(message.payload?.code).toBe('INVALID_MESSAGE');
      expect(message.payload?.message).toBe('Invalid message format');

      await closeWebSocket(ws);
    });
  });

  describe('Real-time Notifications', () => {
    it('should receive notification when created', async () => {
      const { ws } = await connectAndWaitForWelcome(`${wsUrl}?token=${userToken}`);

      await notificationService.create({
        user_id: userId,
        type: 'job_alert',
        title: 'New Job Match',
        message: 'A new job matching your preferences',
        data: { job_id: 123 },
      });

      const message = await waitForMessage(ws, candidate => candidate.type === 'notification');

      expect(message.payload?.notification).toMatchObject({
        user_id: userId,
        type: 'job_alert',
        title: 'New Job Match',
        message: 'A new job matching your preferences',
        data: { job_id: 123 },
        is_read: false,
      });

      await closeWebSocket(ws);
    });

    it('should not receive notification for different user', async () => {
      const { ws } = await connectAndWaitForWelcome(`${wsUrl}?token=${userToken}`);

      await notificationService.create({
        user_id: 999,
        type: 'job_alert',
        title: 'New Job Match',
        message: 'A new job matching your preferences',
      });

      const receivedUnexpectedNotification = await new Promise<boolean>((resolve, reject) => {
        const timeout = setTimeout(() => {
          cleanup();
          resolve(false);
        }, 500);

        const cleanup = () => {
          clearTimeout(timeout);
          ws.off('message', handleMessage);
          ws.off('error', handleError);
        };

        const handleMessage = (data: WebSocket.RawData) => {
          const message: WSMessage = JSON.parse(data.toString());
          if (message.type !== 'notification') {
            return;
          }

          cleanup();
          resolve(true);
        };

        const handleError = (error: Error) => {
          cleanup();
          reject(error);
        };

        ws.on('message', handleMessage);
        ws.once('error', handleError);
      });

      expect(receivedUnexpectedNotification).toBe(false);

      await closeWebSocket(ws);
    });
  });

  describe('Multiple Connections', () => {
    it('should handle multiple connections for same user', async () => {
      const [{ ws: ws1 }, { ws: ws2 }] = await Promise.all([
        connectAndWaitForWelcome(`${wsUrl}?token=${userToken}`),
        connectAndWaitForWelcome(`${wsUrl}?token=${userToken}`),
      ]);

      await notificationService.create({
        user_id: userId,
        type: 'system',
        title: 'System Update',
        message: 'System maintenance scheduled',
      });

      const [message1, message2] = await Promise.all([
        waitForMessage(ws1, message => message.type === 'notification'),
        waitForMessage(ws2, message => message.type === 'notification'),
      ]);

      expect(message1.payload?.notification).toMatchObject({
        user_id: userId,
        type: 'system',
        title: 'System Update',
        message: 'System maintenance scheduled',
      });

      expect(message2.payload?.notification).toMatchObject({
        user_id: userId,
        type: 'system',
        title: 'System Update',
        message: 'System maintenance scheduled',
      });

      await Promise.all([closeWebSocket(ws1), closeWebSocket(ws2)]);
    });
  });
});
