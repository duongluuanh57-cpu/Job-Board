/**
 * Service Registry
 * Central registry for all microservices
 * Enables service discovery and health monitoring
 */

import cluster from 'node:cluster';
import { logger } from '../utils/logger.js';

type ServiceMetadataValue =
  | string
  | number
  | boolean
  | null
  | ServiceMetadataValue[]
  | { [key: string]: ServiceMetadataValue };

export interface ServiceInfo {
  name: string;
  version: string;
  status: 'healthy' | 'unhealthy' | 'starting' | 'stopping';
  url?: string;
  port?: number;
  healthCheckUrl?: string;
  lastHealthCheck?: Date;
  metadata?: Record<string, ServiceMetadataValue>;
}

export interface ServiceHealthCheck {
  healthy: boolean;
  message?: string;
  details?: Record<string, ServiceMetadataValue>;
}

class ServiceRegistry {
  private services: Map<string, ServiceInfo> = new Map();
  private healthCheckInterval: ReturnType<typeof setInterval> | null = null;

  private shouldLog(): boolean {
    return !cluster.worker || cluster.worker.id === 1;
  }

  /**
   * Register a service
   */
  register(service: ServiceInfo): void {
    this.services.set(service.name, {
      ...service,
      status: 'starting',
      lastHealthCheck: new Date(),
    });
    logger.info(`Service registered: ${service.name} v${service.version}`);
  }

  /**
   * Unregister a service
   */
  unregister(serviceName: string): void {
    const service = this.services.get(serviceName);
    if (service) {
      service.status = 'stopping';
      this.services.delete(serviceName);
      logger.info(`Service unregistered: ${serviceName}`);
    }
  }

  /**
   * Update service status
   */
  updateStatus(serviceName: string, status: ServiceInfo['status']): void {
    const service = this.services.get(serviceName);
    if (service) {
      service.status = status;
      service.lastHealthCheck = new Date();
      logger.debug(`Service status updated: ${serviceName} -> ${status}`);
    }
  }

  /**
   * Get service info
   */
  getService(serviceName: string): ServiceInfo | undefined {
    return this.services.get(serviceName);
  }

  /**
   * Get all services
   */
  getAllServices(): ServiceInfo[] {
    return Array.from(this.services.values());
  }

  /**
   * Get healthy services
   */
  getHealthyServices(): ServiceInfo[] {
    return this.getAllServices().filter(s => s.status === 'healthy');
  }

  /**
   * Check if service is healthy
   */
  isHealthy(serviceName: string): boolean {
    const service = this.services.get(serviceName);
    return service?.status === 'healthy';
  }

  /**
   * Start health check monitoring
   */
  startHealthChecks(intervalMs: number = 30000): void {
    if (this.healthCheckInterval) {
      return;
    }

    this.healthCheckInterval = setInterval(() => {
      this.performHealthChecks();
    }, intervalMs);

    logger.info('Service health checks started');
  }

  /**
   * Stop health check monitoring
   */
  stopHealthChecks(): void {
    if (this.healthCheckInterval) {
      clearInterval(this.healthCheckInterval);
      this.healthCheckInterval = null;
      logger.info('Service health checks stopped');
    }
  }

  /**
   * Perform health checks on all services
   */
  private async performHealthChecks(): Promise<void> {
    for (const [name, service] of this.services) {
      try {
        // For now, just mark as healthy if registered
        // In real microservices, would make HTTP call to health endpoint
        if (service.status === 'starting') {
          this.updateStatus(name, 'healthy');
        }
      } catch (error) {
        logger.error(`Health check failed for ${name}`, error);
        this.updateStatus(name, 'unhealthy');
      }
    }
  }

  /**
   * Get registry statistics
   */
  getStats(): {
    total: number;
    healthy: number;
    unhealthy: number;
    starting: number;
    stopping: number;
  } {
    const services = this.getAllServices();
    return {
      total: services.length,
      healthy: services.filter(s => s.status === 'healthy').length,
      unhealthy: services.filter(s => s.status === 'unhealthy').length,
      starting: services.filter(s => s.status === 'starting').length,
      stopping: services.filter(s => s.status === 'stopping').length,
    };
  }

  /**
   * Clear all services (for testing)
   */
  clear(): void {
    this.services.clear();
    this.stopHealthChecks();
  }
}

// Export singleton instance
export const serviceRegistry = new ServiceRegistry();
