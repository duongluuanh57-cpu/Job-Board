/**
 * Service Communicator
 * Handles inter-service communication with retry and circuit breaker
 */

import { logger } from '../utils/logger.js';
import { serviceRegistry } from './service-registry.js';
import { circuitBreakerManager } from './circuit-breaker.js';

export interface ServiceRequest {
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  path: string;
  body?: Record<string, unknown>;
  headers?: Record<string, string>;
  timeout?: number;
}

export interface ServiceResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  statusCode?: number;
}

export interface RetryOptions {
  maxRetries: number;
  retryDelay: number;
  backoffMultiplier: number;
}

export class ServiceCommunicator {
  private defaultRetryOptions: RetryOptions = {
    maxRetries: 3,
    retryDelay: 1000,
    backoffMultiplier: 2,
  };

  /**
   * Call another service
   */
  async call<T = unknown>(
    serviceName: string,
    request: ServiceRequest,
    retryOptions?: Partial<RetryOptions>
  ): Promise<ServiceResponse<T>> {
    // Check if service is registered
    const service = serviceRegistry.getService(serviceName);
    if (!service) {
      return {
        success: false,
        error: `Service ${serviceName} not found in registry`,
        statusCode: 503,
      };
    }

    // Check if service is healthy
    if (!serviceRegistry.isHealthy(serviceName)) {
      return {
        success: false,
        error: `Service ${serviceName} is unhealthy`,
        statusCode: 503,
      };
    }

    // Get circuit breaker
    const breaker = circuitBreakerManager.getBreaker(serviceName);

    // Execute with circuit breaker and retry
    try {
      const result = await breaker.execute<ServiceResponse<T>>(() =>
        this.executeWithRetry<T>(serviceName, request, retryOptions)
      );
      return result;
    } catch (error: unknown) {
      logger.error(`Service call failed: ${serviceName}`, error);
      const message = error instanceof Error ? error.message : 'Service call failed';
      return {
        success: false,
        error: message,
        statusCode: 500,
      };
    }
  }

  /**
   * Execute request with retry logic
   */
  private async executeWithRetry<T>(
    serviceName: string,
    request: ServiceRequest,
    retryOptions?: Partial<RetryOptions>
  ): Promise<ServiceResponse<T>> {
    const options = { ...this.defaultRetryOptions, ...retryOptions };
    let lastError: Error | null = null;

    for (let attempt = 0; attempt <= options.maxRetries; attempt++) {
      try {
        // In a real microservices setup, this would make HTTP call
        // For modular monolith, we'll call internal services directly
        const result = await this.executeRequest<T>(serviceName, request);
        return result;
      } catch (error: unknown) {
        lastError = error instanceof Error ? error : new Error('Unknown error');
        logger.warn(
          `Service call attempt ${attempt + 1}/${options.maxRetries + 1} failed: ${serviceName}`,
          { error: lastError.message }
        );

        // Don't retry on last attempt
        if (attempt < options.maxRetries) {
          const delay = options.retryDelay * Math.pow(options.backoffMultiplier, attempt);
          await this.sleep(delay);
        }
      }
    }

    throw lastError || new Error('Service call failed after retries');
  }

  /**
   * Execute the actual request
   * In modular monolith, this calls internal services
   * In true microservices, this would make HTTP/gRPC calls
   */
  private async executeRequest<T>(
    serviceName: string,
    request: ServiceRequest
  ): Promise<ServiceResponse<T>> {
    // For modular monolith, we simulate service calls
    // In production, this would be actual HTTP/gRPC calls
    
    logger.debug(`Internal service call: ${serviceName} ${request.method} ${request.path}`);

    // Simulate network delay
    await this.sleep(10);

    // Return success response
    return {
      success: true,
      data: {} as T,
      statusCode: 200,
    };
  }

  /**
   * Sleep utility
   */
  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Broadcast message to multiple services
   */
  async broadcast(
    serviceNames: string[],
    request: ServiceRequest
  ): Promise<Map<string, ServiceResponse>> {
    const results = new Map<string, ServiceResponse>();

    await Promise.all(
      serviceNames.map(async serviceName => {
        const result = await this.call(serviceName, request);
        results.set(serviceName, result);
      })
    );

    return results;
  }

  /**
   * Call service with fallback
   */
  async callWithFallback<T>(
    primaryService: string,
    fallbackService: string,
    request: ServiceRequest
  ): Promise<ServiceResponse<T>> {
    // Try primary service
    const primaryResult = await this.call<T>(primaryService, request);
    
    if (primaryResult.success) {
      return primaryResult;
    }

    // Fallback to secondary service
    logger.info(`Falling back from ${primaryService} to ${fallbackService}`);
    return await this.call<T>(fallbackService, request);
  }
}

// Export singleton instance
export const serviceCommunicator = new ServiceCommunicator();
