# Node.js Best Practices Plan

#backend #nodejs #best-practices #production #reliability

> **Priority:** 🟡 HIGH - Production-ready Node.js practices cần thiết cho stability

## Related Documents
- [[Backend Development Guide]] - Main workflow
- [[Fastify Development Plan]] - Overall backend roadmap
- [[Docker Containerization Plan]] - Deployment
- [[Latency Optimization Plan]] - Performance

---

## 📊 Current Status

### What We Have ⚠️
- **PARTIAL** - Có basic error handling
- Có logging với Pino
- Có environment variables
- Chưa có graceful shutdown
- Chưa có circuit breaker
- Chưa có proper process management

### What We Need ✅
- Graceful shutdown handling
- Circuit breaker pattern
- Retry with exponential backoff
- Health checks (liveness/readiness)
- Process management
- Resource monitoring
- Error recovery strategies

---

## 🎯 Implementation Phases

### Phase 1: Graceful Shutdown (Week 1)

**Goal:** Handle shutdown signals properly without dropping requests

#### Task 1.1: Implement Graceful Shutdown
```typescript
// src/server.ts
import { FastifyInstance } from 'fastify';
import { logger } from './services/logger.service';
import { db } from './config/database';
import { redis } from './services/redis.service';

export class Server {
  private app: FastifyInstance;
  private isShuttingDown = false;

  constructor(app: FastifyInstance) {
    this.app = app;
    this.setupShutdownHandlers();
  }

  private setupShutdownHandlers(): void {
    // Handle SIGTERM (Docker, Kubernetes)
    process.on('SIGTERM', () => this.gracefulShutdown('SIGTERM'));
    
    // Handle SIGINT (Ctrl+C)
    process.on('SIGINT', () => this.gracefulShutdown('SIGINT'));
    
    // Handle uncaught exceptions
    process.on('uncaughtException', (error) => {
      logger.error('Uncaught exception', error);
      this.gracefulShutdown('uncaughtException');
    });
    
    // Handle unhandled promise rejections
    process.on('unhandledRejection', (reason, promise) => {
      logger.error('Unhandled rejection', { reason, promise });
      this.gracefulShutdown('unhandledRejection');
    });
  }

  private async gracefulShutdown(signal: string): Promise<void> {
    if (this.isShuttingDown) {
      logger.warn('Shutdown already in progress');
      return;
    }

    this.isShuttingDown = true;
    logger.info(`${signal} received, starting graceful shutdown`);

    // Set a timeout to force shutdown if graceful shutdown takes too long
    const forceShutdownTimeout = setTimeout(() => {
      logger.error('Graceful shutdown timeout, forcing exit');
      process.exit(1);
    }, 30000); // 30 seconds

    try {
      // 1. Stop accepting new requests
      logger.info('Closing HTTP server');
      await this.app.close();
      logger.info('HTTP server closed');

      // 2. Close database connections
      logger.info('Closing database connections');
      await db.end();
      logger.info('Database connections closed');

      // 3. Close Redis connections
      logger.info('Closing Redis connections');
      await redis.close();
      logger.info('Redis connections closed');

      // 4. Flush logs
      logger.info('Flushing logs');
      await logger.flush();

      clearTimeout(forceShutdownTimeout);
      logger.info('Graceful shutdown completed');
      process.exit(0);
    } catch (error) {
      logger.error('Error during graceful shutdown', error);
      clearTimeout(forceShutdownTimeout);
      process.exit(1);
    }
  }

  async start(port: number): Promise<void> {
    try {
      await this.app.listen({ port, host: '0.0.0.0' });
      logger.info(`Server listening on port ${port}`);
    } catch (error) {
      logger.error('Failed to start server', error);
      process.exit(1);
    }
  }
}

// Usage
const server = new Server(app);
await server.start(4000);
```

**Acceptance Criteria:**
- [ ] SIGTERM handled gracefully
- [ ] SIGINT handled gracefully
- [ ] No requests dropped during shutdown
- [ ] All connections closed properly
- [ ] Timeout for forced shutdown

#### Task 1.2: Add Readiness Check
```typescript
// src/middleware/readiness.middleware.ts
import { FastifyRequest, FastifyReply } from 'fastify';

let isReady = false;
let isShuttingDown = false;

export function setReady(ready: boolean): void {
  isReady = ready;
}

export function setShuttingDown(shuttingDown: boolean): void {
  isShuttingDown = shuttingDown;
}

export async function readinessMiddleware(
  req: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  if (isShuttingDown) {
    reply.code(503).send({ status: 'shutting_down' });
    return;
  }

  if (!isReady) {
    reply.code(503).send({ status: 'not_ready' });
    return;
  }
}

// Apply to all routes except health checks
app.addHook('onRequest', async (req, reply) => {
  if (!req.url.startsWith('/health')) {
    await readinessMiddleware(req, reply);
  }
});
```

**Acceptance Criteria:**
- [ ] Readiness check implemented
- [ ] 503 returned when shutting down
- [ ] Load balancer can detect shutdown
- [ ] No new requests accepted during shutdown

---

### Phase 2: Circuit Breaker Pattern (Week 2)

**Goal:** Prevent cascading failures when external services fail

#### Task 2.1: Install and Configure Circuit Breaker
```bash
npm install opossum @types/opossum
```

```typescript
// src/utils/circuit-breaker.ts
import CircuitBreaker from 'opossum';
import { logger } from '../services/logger.service';

export interface CircuitBreakerOptions {
  timeout?: number;
  errorThresholdPercentage?: number;
  resetTimeout?: number;
  rollingCountTimeout?: number;
  rollingCountBuckets?: number;
  name?: string;
}

export function createCircuitBreaker<T extends (...args: any[]) => Promise<any>>(
  fn: T,
  options: CircuitBreakerOptions = {}
): CircuitBreaker<Parameters<T>, ReturnType<T>> {
  const {
    timeout = 3000,
    errorThresholdPercentage = 50,
    resetTimeout = 30000,
    rollingCountTimeout = 10000,
    rollingCountBuckets = 10,
    name = fn.name || 'anonymous'
  } = options;

  const breaker = new CircuitBreaker(fn, {
    timeout,
    errorThresholdPercentage,
    resetTimeout,
    rollingCountTimeout,
    rollingCountBuckets,
    name
  });

  // Event listeners
  breaker.on('open', () => {
    logger.warn(`Circuit breaker opened: ${name}`);
  });

  breaker.on('halfOpen', () => {
    logger.info(`Circuit breaker half-open: ${name}`);
  });

  breaker.on('close', () => {
    logger.info(`Circuit breaker closed: ${name}`);
  });

  breaker.on('timeout', () => {
    logger.warn(`Circuit breaker timeout: ${name}`);
  });

  breaker.on('reject', () => {
    logger.warn(`Circuit breaker rejected request: ${name}`);
  });

  return breaker;
}
```

**Acceptance Criteria:**
- [ ] Circuit breaker library installed
- [ ] Circuit breaker factory created
- [ ] Event logging implemented
- [ ] Configurable options

#### Task 2.2: Apply Circuit Breaker to External Calls
```typescript
// src/services/external-api.service.ts
import { createCircuitBreaker } from '../utils/circuit-breaker';

export class ExternalApiService {
  private breaker: CircuitBreaker;

  constructor() {
    this.breaker = createCircuitBreaker(
      this.callExternalApi.bind(this),
      {
        timeout: 5000,
        errorThresholdPercentage: 50,
        resetTimeout: 30000,
        name: 'external-api'
      }
    );

    // Fallback when circuit is open
    this.breaker.fallback(() => {
      logger.warn('Using fallback for external API');
      return { data: null, cached: true };
    });
  }

  private async callExternalApi(endpoint: string): Promise<any> {
    const response = await fetch(`https://api.example.com${endpoint}`);
    if (!response.ok) {
      throw new Error(`API error: ${response.status}`);
    }
    return response.json();
  }

  async get(endpoint: string): Promise<any> {
    return await this.breaker.fire(endpoint);
  }

  getStats() {
    return {
      name: this.breaker.name,
      state: this.breaker.opened ? 'open' : this.breaker.halfOpen ? 'half-open' : 'closed',
      stats: this.breaker.stats
    };
  }
}

export const externalApi = new ExternalApiService();
```

**Acceptance Criteria:**
- [ ] Circuit breaker applied to external APIs
- [ ] Fallback mechanism working
- [ ] Circuit opens on failures
- [ ] Circuit resets after timeout

#### Task 2.3: Circuit Breaker Monitoring
```typescript
// src/routes/admin/circuit-breaker.routes.ts
import { FastifyInstance } from 'fastify';
import { externalApi } from '../../services/external-api.service';

export async function circuitBreakerRoutes(app: FastifyInstance) {
  app.get('/admin/circuit-breakers', async (req, reply) => {
    const stats = externalApi.getStats();
    return reply.send(stats);
  });

  app.post('/admin/circuit-breakers/:name/reset', async (req, reply) => {
    // Reset circuit breaker manually
    externalApi.breaker.close();
    return reply.send({ message: 'Circuit breaker reset' });
  });
}
```

**Acceptance Criteria:**
- [ ] Circuit breaker stats endpoint
- [ ] Manual reset endpoint
- [ ] Monitoring dashboard
- [ ] Alerts on circuit open

---

### Phase 3: Retry Strategies (Week 3)

#### Task 3.1: Exponential Backoff Retry
```typescript
// src/utils/retry.ts
export interface RetryOptions {
  maxRetries?: number;
  baseDelay?: number;
  maxDelay?: number;
  factor?: number;
  jitter?: boolean;
}

export async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> {
  const {
    maxRetries = 3,
    baseDelay = 1000,
    maxDelay = 30000,
    factor = 2,
    jitter = true
  } = options;

  let lastError: Error;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error as Error;

      if (attempt === maxRetries) {
        throw new Error(
          `Max retries (${maxRetries}) exceeded. Last error: ${lastError.message}`
        );
      }

      // Calculate delay with exponential backoff
      let delay = Math.min(baseDelay * Math.pow(factor, attempt), maxDelay);

      // Add jitter to prevent thundering herd
      if (jitter) {
        delay = delay * (0.5 + Math.random() * 0.5);
      }

      logger.warn(`Retry attempt ${attempt + 1}/${maxRetries} after ${delay}ms`, {
        error: lastError.message
      });

      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }

  throw lastError!;
}

// Conditional retry (only for specific errors)
export async function retryOnCondition<T>(
  fn: () => Promise<T>,
  shouldRetry: (error: Error) => boolean,
  options: RetryOptions = {}
): Promise<T> {
  const { maxRetries = 3, baseDelay = 1000 } = options;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      const err = error as Error;

      if (attempt === maxRetries || !shouldRetry(err)) {
        throw err;
      }

      const delay = baseDelay * Math.pow(2, attempt);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }

  throw new Error('Unreachable');
}
```

**Acceptance Criteria:**
- [ ] Exponential backoff implemented
- [ ] Jitter added
- [ ] Conditional retry supported
- [ ] Max delay enforced

#### Task 3.2: Apply Retry to Database Operations
```typescript
// src/services/database-retry.service.ts
import { retryWithBackoff, retryOnCondition } from '../utils/retry';

export class DatabaseRetryService {
  async queryWithRetry<T>(
    query: () => Promise<T>
  ): Promise<T> {
    return retryOnCondition(
      query,
      (error) => {
        // Retry on connection errors, not on query errors
        return error.message.includes('ECONNREFUSED') ||
               error.message.includes('ETIMEDOUT') ||
               error.message.includes('Connection lost');
      },
      {
        maxRetries: 3,
        baseDelay: 1000
      }
    );
  }

  async transactionWithRetry<T>(
    transaction: () => Promise<T>
  ): Promise<T> {
    return retryOnCondition(
      transaction,
      (error) => {
        // Retry on deadlock or lock timeout
        return error.message.includes('Deadlock') ||
               error.message.includes('Lock wait timeout');
      },
      {
        maxRetries: 5,
        baseDelay: 100
      }
    );
  }
}

export const dbRetry = new DatabaseRetryService();
```

**Acceptance Criteria:**
- [ ] Database retry implemented
- [ ] Connection errors retried
- [ ] Deadlocks retried
- [ ] Query errors not retried

---

### Phase 4: Health Checks & Monitoring (Week 4)

#### Task 4.1: Comprehensive Health Checks
```typescript
// src/routes/health.routes.ts
import { FastifyInstance } from 'fastify';
import { db } from '../config/database';
import { redis } from '../services/redis.service';

export async function healthRoutes(app: FastifyInstance) {
  // Liveness probe - is the app running?
  app.get('/health/live', async (req, reply) => {
    return reply.send({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // Readiness probe - is the app ready to serve traffic?
  app.get('/health/ready', async (req, reply) => {
    const checks = await Promise.allSettled([
      checkDatabase(),
      checkRedis(),
      checkExternalAPI()
    ]);

    const results = {
      database: checks[0].status === 'fulfilled' ? 'healthy' : 'unhealthy',
      redis: checks[1].status === 'fulfilled' ? 'healthy' : 'unhealthy',
      external_api: checks[2].status === 'fulfilled' ? 'healthy' : 'unhealthy'
    };

    const allHealthy = Object.values(results).every(v => v === 'healthy');

    return reply.code(allHealthy ? 200 : 503).send({
      status: allHealthy ? 'ready' : 'not_ready',
      checks: results,
      timestamp: new Date().toISOString()
    });
  });

  // Detailed health check
  app.get('/health', async (req, reply) => {
    const checks = await Promise.allSettled([
      checkDatabase(),
      checkRedis(),
      checkExternalAPI()
    ]);

    const results = {
      database: {
        status: checks[0].status === 'fulfilled' ? 'healthy' : 'unhealthy',
        latency: checks[0].status === 'fulfilled' ? checks[0].value : null,
        error: checks[0].status === 'rejected' ? checks[0].reason.message : null
      },
      redis: {
        status: checks[1].status === 'fulfilled' ? 'healthy' : 'unhealthy',
        latency: checks[1].status === 'fulfilled' ? checks[1].value : null,
        error: checks[1].status === 'rejected' ? checks[1].reason.message : null
      },
      external_api: {
        status: checks[2].status === 'fulfilled' ? 'healthy' : 'unhealthy',
        latency: checks[2].status === 'fulfilled' ? checks[2].value : null,
        error: checks[2].status === 'rejected' ? checks[2].reason.message : null
      }
    };

    const allHealthy = Object.values(results).every(v => v.status === 'healthy');

    return reply.code(allHealthy ? 200 : 503).send({
      status: allHealthy ? 'healthy' : 'unhealthy',
      uptime: process.uptime(),
      memory: process.memoryUsage(),
      checks: results,
      timestamp: new Date().toISOString()
    });
  });
}

async function checkDatabase(): Promise<number> {
  const start = Date.now();
  await db.execute('SELECT 1');
  return Date.now() - start;
}

async function checkRedis(): Promise<number> {
  const start = Date.now();
  await redis.ping();
  return Date.now() - start;
}

async function checkExternalAPI(): Promise<number> {
  const start = Date.now();
  // Check external API with timeout
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  
  try {
    await fetch('https://api.example.com/health', { signal: controller.signal });
    return Date.now() - start;
  } finally {
    clearTimeout(timeout);
  }
}
```

**Acceptance Criteria:**
- [ ] Liveness probe implemented
- [ ] Readiness probe implemented
- [ ] Detailed health check
- [ ] Dependency checks

#### Task 4.2: Resource Monitoring
```typescript
// src/services/resource-monitor.service.ts
import { register, Gauge } from 'prom-client';

export class ResourceMonitor {
  private memoryUsage: Gauge;
  private cpuUsage: Gauge;
  private eventLoopLag: Gauge;

  constructor() {
    this.memoryUsage = new Gauge({
      name: 'nodejs_memory_usage_bytes',
      help: 'Node.js memory usage',
      labelNames: ['type']
    });

    this.cpuUsage = new Gauge({
      name: 'nodejs_cpu_usage_percent',
      help: 'Node.js CPU usage percentage'
    });

    this.eventLoopLag = new Gauge({
      name: 'nodejs_eventloop_lag_seconds',
      help: 'Event loop lag in seconds'
    });

    this.startMonitoring();
  }

  private startMonitoring(): void {
    // Monitor memory every 10 seconds
    setInterval(() => {
      const mem = process.memoryUsage();
      this.memoryUsage.set({ type: 'rss' }, mem.rss);
      this.memoryUsage.set({ type: 'heapTotal' }, mem.heapTotal);
      this.memoryUsage.set({ type: 'heapUsed' }, mem.heapUsed);
      this.memoryUsage.set({ type: 'external' }, mem.external);
    }, 10000);

    // Monitor event loop lag
    let lastCheck = Date.now();
    setInterval(() => {
      const now = Date.now();
      const lag = (now - lastCheck - 1000) / 1000; // Expected 1s, actual lag
      this.eventLoopLag.set(Math.max(0, lag));
      lastCheck = now;
    }, 1000);

    // Monitor CPU usage
    let lastCpuUsage = process.cpuUsage();
    setInterval(() => {
      const cpuUsage = process.cpuUsage(lastCpuUsage);
      const totalUsage = (cpuUsage.user + cpuUsage.system) / 1000000; // Convert to seconds
      this.cpuUsage.set(totalUsage);
      lastCpuUsage = process.cpuUsage();
    }, 5000);
  }
}

export const resourceMonitor = new ResourceMonitor();
```

**Acceptance Criteria:**
- [ ] Memory monitoring
- [ ] CPU monitoring
- [ ] Event loop lag monitoring
- [ ] Prometheus metrics

---

## 📋 Deliverables

### Files to Create
1. `src/server.ts` - Server with graceful shutdown
2. `src/middleware/readiness.middleware.ts` - Readiness check
3. `src/utils/circuit-breaker.ts` - Circuit breaker factory
4. `src/utils/retry.ts` - Retry utilities
5. `src/routes/health.routes.ts` - Health check endpoints
6. `src/services/resource-monitor.service.ts` - Resource monitoring
7. `docs/production-checklist.md` - Production readiness checklist

### Documentation Updates
- [ ] Update [[Backend Development Guide]] with best practices
- [ ] Create troubleshooting guide
- [ ] Document circuit breaker patterns
- [ ] Add monitoring guide

---

## 🎯 Success Criteria

### Phase 1 Success
- [x] Graceful shutdown working
- [x] No dropped requests
- [x] All connections closed
- [x] Readiness check functional

### Phase 2 Success
- [x] Circuit breaker implemented
- [x] Fallback mechanisms working
- [x] No cascading failures
- [x] Monitoring operational

### Phase 3 Success
- [x] Retry logic implemented
- [x] Exponential backoff working
- [x] Transient failures handled
- [x] No infinite retries

### Phase 4 Success
- [x] Health checks comprehensive
- [x] Resource monitoring active
- [x] Alerts configured
- [x] Production ready

---

## 🔧 Technical Requirements

### Process Signals
```bash
SIGTERM - Graceful shutdown (Kubernetes, Docker)
SIGINT  - Interrupt (Ctrl+C)
SIGKILL - Force kill (cannot be caught)
```

### Health Check Endpoints
```
/health/live   - Liveness probe (200 = alive)
/health/ready  - Readiness probe (200 = ready, 503 = not ready)
/health        - Detailed health check
```

### Circuit Breaker Thresholds
```typescript
{
  timeout: 3000,                    // 3 seconds
  errorThresholdPercentage: 50,     // Open at 50% errors
  resetTimeout: 30000,              // Try again after 30s
  rollingCountTimeout: 10000,       // 10s window
}
```

---

## 🚀 Quick Start Commands

### Development
```bash
# Start with graceful shutdown
npm run dev

# Test shutdown
kill -SIGTERM <pid>

# Check health
curl http://localhost:4000/health

# Check circuit breaker stats
curl http://localhost:4000/admin/circuit-breakers
```

### Production
```bash
# Start with PM2
pm2 start dist/index.js --name backend-api

# Graceful reload
pm2 reload backend-api

# Monitor
pm2 monit
```

---

## 📊 Metrics & Monitoring

### Target Metrics
- Graceful shutdown time: < 10s
- Circuit breaker recovery: < 30s
- Retry success rate: > 90%
- Health check latency: < 100ms

### Alerts
```yaml
- alert: HighEventLoopLag
  expr: nodejs_eventloop_lag_seconds > 1
  for: 5m
  annotations:
    summary: "Event loop lag > 1s"

- alert: CircuitBreakerOpen
  expr: circuit_breaker_state == 1
  for: 5m
  annotations:
    summary: "Circuit breaker open"
```

---

## 🔗 Related Skills
- `.agents/skills/backend/2_core/nodejs-best-practices/SKILL.md`
- Graceful shutdown
- Circuit breaker
- Retry patterns
- Health checks

---

*Tags: #backend #nodejs #best-practices #production #reliability*  
*Priority: 🟡 HIGH*  
*Estimated Time: 4 weeks*  
*Last updated: 2026-04-22*
