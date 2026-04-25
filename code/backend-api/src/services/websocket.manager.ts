/**
 * WebSocket Manager
 * Manages WebSocket connections and message broadcasting
 */

import type { WebSocket } from 'ws';
import type { WSMessage, Notification } from '../types/notification.js';
import { logger } from '../utils/logger.js';

interface AuthenticatedWebSocket extends WebSocket {
  userId?: number;
  isAlive?: boolean;
}

export class WebSocketManager {
  private connections: Map<number, Set<AuthenticatedWebSocket>> = new Map();
  private heartbeatInterval: ReturnType<typeof setInterval> | null = null;

  constructor() {
    this.startHeartbeat();
  }

  /**
   * Register a new WebSocket connection for a user
   */
  register(userId: number, ws: AuthenticatedWebSocket): void {
    ws.userId = userId;
    ws.isAlive = true;

    // Add to connections map
    if (!this.connections.has(userId)) {
      this.connections.set(userId, new Set());
    }
    this.connections.get(userId)!.add(ws);

    logger.info(`WebSocket registered for user ${userId}. Total connections: ${this.getConnectionCount()}`);

    // Setup pong handler for heartbeat
    ws.on('pong', () => {
      ws.isAlive = true;
    });

    // Handle connection close
    ws.on('close', () => {
      this.unregister(userId, ws);
    });

    // Handle errors
    ws.on('error', (error) => {
      logger.error(`WebSocket error for user ${userId}:`, error);
      this.unregister(userId, ws);
    });
  }

  /**
   * Unregister a WebSocket connection
   */
  unregister(userId: number, ws: AuthenticatedWebSocket): void {
    const userConnections = this.connections.get(userId);
    if (userConnections) {
      userConnections.delete(ws);
      if (userConnections.size === 0) {
        this.connections.delete(userId);
      }
    }

    logger.info(`WebSocket unregistered for user ${userId}. Total connections: ${this.getConnectionCount()}`);
  }

  /**
   * Send message to a specific user (all their connections)
   */
  sendToUser(userId: number, message: WSMessage): void {
    const userConnections = this.connections.get(userId);
    if (!userConnections || userConnections.size === 0) {
      logger.debug(`No active connections for user ${userId}`);
      return;
    }

    const messageStr = JSON.stringify({
      ...message,
      timestamp: Date.now(),
    });

    let sentCount = 0;
    userConnections.forEach((ws) => {
      if (ws.readyState === ws.OPEN) {
        ws.send(messageStr);
        sentCount++;
      }
    });

    logger.debug(`Sent message to user ${userId} (${sentCount}/${userConnections.size} connections)`);
  }

  /**
   * Send notification to user
   */
  sendNotification(userId: number, notification: Notification): void {
    this.sendToUser(userId, {
      type: 'notification',
      payload: { notification },
    });
  }

  /**
   * Broadcast message to all connected users
   */
  broadcast(message: WSMessage): void {
    const messageStr = JSON.stringify({
      ...message,
      timestamp: Date.now(),
    });

    let sentCount = 0;
    this.connections.forEach((userConnections) => {
      userConnections.forEach((ws) => {
        if (ws.readyState === ws.OPEN) {
          ws.send(messageStr);
          sentCount++;
        }
      });
    });

    logger.debug(`Broadcast message to ${sentCount} connections`);
  }

  /**
   * Get number of active connections
   */
  getConnectionCount(): number {
    let count = 0;
    this.connections.forEach((userConnections) => {
      count += userConnections.size;
    });
    return count;
  }

  /**
   * Get number of connected users
   */
  getUserCount(): number {
    return this.connections.size;
  }

  /**
   * Check if user is connected
   */
  isUserConnected(userId: number): boolean {
    const userConnections = this.connections.get(userId);
    return userConnections ? userConnections.size > 0 : false;
  }

  /**
   * Get user connection count
   */
  getUserConnectionCount(userId: number): number {
    const userConnections = this.connections.get(userId);
    return userConnections ? userConnections.size : 0;
  }

  /**
   * Start heartbeat to detect dead connections
   */
  private startHeartbeat(): void {
    this.heartbeatInterval = setInterval(() => {
      this.connections.forEach((userConnections, userId) => {
        userConnections.forEach((ws) => {
          if (ws.isAlive === false) {
            logger.debug(`Terminating dead connection for user ${userId}`);
            ws.terminate();
            this.unregister(userId, ws);
            return;
          }

          ws.isAlive = false;
          ws.ping();
        });
      });
    }, 30000); // 30 seconds
  }

  /**
   * Stop heartbeat and close all connections
   */
  shutdown(): void {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }

    this.connections.forEach((userConnections) => {
      userConnections.forEach((ws) => {
        ws.close(1000, 'Server shutdown');
      });
    });

    this.connections.clear();
    logger.info('WebSocket manager shutdown complete');
  }
}

// Export singleton instance
export const wsManager = new WebSocketManager();
