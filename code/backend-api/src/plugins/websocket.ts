/**
 * WebSocket Plugin
 * Fastify plugin for WebSocket support with authentication
 */

import type { FastifyInstance } from 'fastify';
import type { WebSocket } from 'ws';
import fastifyWebsocket from '@fastify/websocket';
import { wsManager } from '../services/websocket.manager.js';
import { verifyToken } from '../middleware/auth.js';
import type { WSMessage } from '../types/notification.js';
import { logger } from '../utils/logger.js';

export async function registerWebSocket(app: FastifyInstance): Promise<void> {
  // Register WebSocket plugin
  await app.register(fastifyWebsocket, {
    options: {
      maxPayload: 1048576, // 1MB
      clientTracking: true,
    },
  });

  // WebSocket route with authentication
  app.get('/ws', { websocket: true }, async (socket: WebSocket, request) => {
    try {
      // Extract token from query parameter
      const query = request.query as { token?: string };
      const token = query.token;
      
      if (!token) {
        socket.close(4001, 'Authentication required');
        return;
      }

      // Verify JWT token
      const decoded = verifyToken(token);
      const userId = decoded.userId;

      // Register connection
      wsManager.register(userId, socket);

      // Send welcome message
      socket.send(JSON.stringify({
        type: 'system',
        payload: { message: 'Connected successfully' },
        timestamp: Date.now(),
      }));

      // Handle incoming messages
      socket.on('message', (data: Buffer) => {
        try {
          const message: WSMessage = JSON.parse(data.toString());
          handleMessage(userId, message, socket);
        } catch (error) {
          logger.error(`Failed to parse WebSocket message from user ${userId}:`, error);
          socket.send(JSON.stringify({
            type: 'error',
            payload: { 
              code: 'INVALID_MESSAGE',
              message: 'Invalid message format' 
            },
            timestamp: Date.now(),
          }));
        }
      });

    } catch (error: unknown) {
      logger.error('WebSocket authentication failed:', error);
      const message = error instanceof Error ? error.message : 'Authentication failed';
      socket.close(4001, message);
    }
  });

  logger.info('WebSocket plugin registered');
}

/**
 * Handle incoming WebSocket messages
 */
function handleMessage(userId: number, message: WSMessage, socket: WebSocket): void {
  switch (message.type) {
    case 'ping':
      // Respond to ping
      socket.send(JSON.stringify({
        type: 'pong',
        timestamp: Date.now(),
      }));
      break;

    case 'subscribe':
      // Handle subscription (future feature)
      logger.debug(`User ${userId} subscribed to ${message.payload?.channel}`);
      break;

    case 'unsubscribe':
      // Handle unsubscription (future feature)
      logger.debug(`User ${userId} unsubscribed from ${message.payload?.channel}`);
      break;

    default:
      logger.warn(`Unknown message type from user ${userId}: ${message.type}`);
      socket.send(JSON.stringify({
        type: 'error',
        payload: {
          code: 'UNKNOWN_MESSAGE_TYPE',
          message: `Unknown message type: ${message.type}`,
        },
        timestamp: Date.now(),
      }));
  }
}
