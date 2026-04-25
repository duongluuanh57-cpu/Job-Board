# Microservices Architecture Guide

Complete guide for the modular monolith architecture with microservices patterns.

## Table of Contents

- [Overview](#overview)
- [Architecture](#architecture)
- [Service Modules](#service-modules)
- [Service Registry](#service-registry)
- [Circuit Breaker](#circuit-breaker)
- [API Gateway](#api-gateway)
- [Service Communication](#service-communication)
- [Health Monitoring](#health-monitoring)
- [Migration Path](#migration-path)

---

## Overview

This implementation uses a **Modular Monolith** architecture with microservices patterns:

- **Single deployment** - All services run in one process
- **Service boundaries** - Clear separation of concerns
- **Service registry** - Central service discovery
- **Circuit breakers** - Fault tolerance
- **Health monitoring** - Service health tracking
- **Easy migration** - Can split into true microservices later

### Why Modular Monolith?

✅ **Advantages:**
- Simpler deployment (single process)
- No network overhead between services
- Easier debugging and testing
- Lower infrastructure costs
- Can migrate to microservices incrementally

❌ **Trade-offs:**
- Single point of failure
- Shared resources (DB, memory)
- Cannot scale services independently
- Deployment affects all services

---

## Architecture

### System Diagram

```
┌─────────────────────────────────────────────────────────┐
│                    API Gateway                          │
│  - Request routing                                      │
│  - Service discovery                                    │
│  - Health monitoring                                    │
│  - Circuit breaker management                           │
└─────────────────────────────────────────────────────────┘
                          │
        ┌─────────────────┼─────────────────┐
        │                 │                 │
┌───────▼────────┐ ┌──────▼──────┐ ┌───────▼────────┐
│  Auth Service  │ │ Jobs Service│ │ Notifications  │
│  - Users       │ │ - Jobs      │ │ - WebSocket    │
│  - Admin       │ │ - Apps      │ │ - Real-time    │
└────────────────┘ └─────────────┘ └────────────────┘
        │                 │                 │
        └─────────────────┼─────────────────┘
                          │
                ┌─────────▼──────────┐
                │ Analytics Service  │
                │ - Search           │
                │ - Analytics        │
                └────────────────────┘
                          │
        ┌─────────────────┼─────────────────┐
        │                 │                 │
┌───────▼────────┐ ┌──────▼──────┐ ┌───────▼────────┐
│    Database    │ │    Redis    │ │   WebSocket    │
│    (MySQL)     │ │   (Cache)   │ │  Connections   │
└────────────────┘ └─────────────┘ └────────────────┘
```

### Service Boundaries

| Service | Responsibility | Endpoints |
|---------|---------------|-----------|
| **Auth Service** | Authentication, users, admin | `/users`, `/admin` |
| **Jobs Service** | Job postings, applications | `/jobs` |
| **Notifications Service** | Real-time notifications, WebSocket | `/notifications`, `/demo` |
| **Analytics Service** | Search, analytics, tracking | `/search`, `/analytics` |
| **API Gateway** | Routing, monitoring, health | `/gateway` |

---

## Service Modules

### 1. Auth Service

**Purpose:** Handle authentication and user management

**Features:**
- User registration and login
- JWT token management
- Role-based access control (RBAC)
- Admin operations
- IP blocking

**Endpoints:**
```
POST   /api/v1/users/register
POST   /api/v1/users/login
POST   /api/v1/users/logout
POST   /api/v1/users/refresh
GET    /api/v1/users/me
PATCH  /api/v1/users/me
POST   /api/v1/admin/block-ip
DELETE /api/v1/admin/unblock-ip
GET    /api/v1/admin/blocked-ips
```

**Module:** `src/modules/auth-service.ts`

### 2. Jobs Service

**Purpose:** Manage job postings and applications

**Features:**
- Job CRUD operations
- Job search and filtering
- Application management
- Badge system (hot, new, urgent)
- Trending jobs

**Endpoints:**
```
GET    /api/v1/jobs/published
GET    /api/v1/jobs/trending
GET    /api/v1/jobs/:id
POST   /api/v1/jobs
PATCH  /api/v1/jobs/:id
DELETE /api/v1/jobs/:id
```

**Module:** `src/modules/jobs-service.ts`

### 3. Notifications Service

**Purpose:** Real-time notifications and WebSocket

**Features:**
- WebSocket connections
- Real-time notification delivery
- Notification CRUD
- Broadcast capabilities
- Connection management

**Endpoints:**
```
GET    /api/v1/notifications
GET    /api/v1/notifications/unread-count
POST   /api/v1/notifications
PATCH  /api/v1/notifications/:id/read
DELETE /api/v1/notifications/:id
WS     /ws (WebSocket)
```

**Module:** `src/modules/notifications-service.ts`

### 4. Analytics Service

**Purpose:** Search and analytics tracking

**Features:**
- Full-text search
- Search suggestions
- Job view tracking
- User activity tracking
- Performance metrics
- Daily aggregation

**Endpoints:**
```
POST   /api/v1/search
GET    /api/v1/search/suggestions
GET    /api/v1/search/popular
POST   /api/v1/analytics/track/view
GET    /api/v1/analytics/jobs/:id
GET    /api/v1/analytics/platform
```

**Module:** `src/modules/analytics-service.ts`

---

## Service Registry

**Purpose:** Central registry for service discovery and health monitoring

### Features

- Service registration
- Health status tracking
- Service discovery
- Automatic health checks

### Usage

```typescript
import { serviceRegistry } from './services/service-registry.js';

// Register a service
serviceRegistry.register({
  name: 'auth-service',
  version: '1.0.0',
  status: 'starting',
  metadata: {
    description: 'Authentication service',
    endpoints: ['/users', '/admin'],
  },
});

// Update status
serviceRegistry.updateStatus('auth-service', 'healthy');

// Get service info
const service = serviceRegistry.getService('auth-service');

// Check if healthy
const isHealthy = serviceRegistry.isHealthy('auth-service');

// Get all services
const services = serviceRegistry.getAllServices();

// Get statistics
const stats = serviceRegistry.getStats();
// { total: 4, healthy: 4, unhealthy: 0, starting: 0, stopping: 0 }
```

### Health Check Monitoring

```typescript
// Start automatic health checks (every 30 seconds)
serviceRegistry.startHealthChecks(30000);

// Stop health checks
serviceRegistry.stopHealthChecks();
```

---

## Circuit Breaker

**Purpose:** Prevent cascading failures and provide fault tolerance

### Pattern

```
CLOSED → (failures) → OPEN → (timeout) → HALF_OPEN → (success) → CLOSED
                                              ↓ (failure)
                                            OPEN
```

### States

- **CLOSED** - Normal operation, requests pass through
- **OPEN** - Too many failures, requests fail immediately
- **HALF_OPEN** - Testing if service recovered

### Usage

```typescript
import { circuitBreakerManager } from './services/circuit-breaker.js';

// Get circuit breaker for a service
const breaker = circuitBreakerManager.getBreaker('jobs-service', {
  failureThreshold: 5,      // Open after 5 failures
  successThreshold: 2,       // Close after 2 successes
  timeout: 3000,             // Request timeout (3s)
  resetTimeout: 60000,       // Try again after 60s
});

// Execute with circuit breaker protection
try {
  const result = await breaker.execute(async () => {
    // Your service call here
    return await someServiceCall();
  });
} catch (error) {
  // Circuit is OPEN or request failed
  console.error('Service unavailable', error);
}

// Get circuit breaker state
const state = breaker.getState(); // 'CLOSED' | 'OPEN' | 'HALF_OPEN'

// Get statistics
const stats = breaker.getStats();
// {
//   state: 'CLOSED',
//   failureCount: 0,
//   successCount: 0,
//   nextAttempt: null
// }

// Reset circuit breaker
breaker.reset();
```

### Manager

```typescript
// Get all circuit breakers
const breakers = circuitBreakerManager.getAllBreakers();

// Get all statistics
const allStats = circuitBreakerManager.getAllStats();

// Reset all circuit breakers
circuitBreakerManager.resetAll();
```

---

## API Gateway

**Purpose:** Central entry point for all API requests

### Features

- Service routing
- Health monitoring
- Circuit breaker management
- Service discovery
- Statistics

### Endpoints

```
GET    /gateway/services              - List all services
GET    /gateway/services/:name        - Get service info
GET    /gateway/health                - Gateway health
GET    /gateway/circuit-breakers      - Circuit breaker status
POST   /gateway/circuit-breakers/:service/reset - Reset breaker
POST   /gateway/circuit-breakers/reset-all      - Reset all
GET    /gateway/stats                 - Gateway statistics
```

### Examples

**List all services:**
```bash
GET /gateway/services

Response:
{
  "data": [
    {
      "name": "auth-service",
      "version": "1.0.0",
      "status": "healthy",
      "metadata": {
        "description": "Authentication service",
        "endpoints": ["/users", "/admin"]
      }
    },
    ...
  ],
  "meta": {
    "total": 4,
    "healthy": 4
  }
}
```

**Gateway health:**
```bash
GET /gateway/health

Response:
{
  "status": "healthy",
  "services": {
    "total": 4,
    "healthy": 4,
    "unhealthy": 0,
    "starting": 0,
    "stopping": 0
  },
  "timestamp": "2026-04-22T14:00:00.000Z"
}
```

**Circuit breaker status:**
```bash
GET /gateway/circuit-breakers

Response:
{
  "data": {
    "auth-service": {
      "state": "CLOSED",
      "failureCount": 0,
      "successCount": 0,
      "nextAttempt": null
    },
    "jobs-service": {
      "state": "OPEN",
      "failureCount": 5,
      "successCount": 0,
      "nextAttempt": "2026-04-22T14:01:00.000Z"
    }
  },
  "meta": {
    "total": 4,
    "open": 1,
    "half_open": 0,
    "closed": 3
  }
}
```

---

## Service Communication

**Purpose:** Handle inter-service communication with retry and fault tolerance

### Features

- Retry logic with exponential backoff
- Circuit breaker integration
- Service discovery
- Timeout handling
- Broadcast to multiple services
- Fallback support

### Usage

```typescript
import { serviceCommunicator } from './services/service-communicator.js';

// Call another service
const response = await serviceCommunicator.call('jobs-service', {
  method: 'GET',
  path: '/jobs/123',
  headers: { 'Authorization': 'Bearer token' },
});

if (response.success) {
  console.log('Job data:', response.data);
} else {
  console.error('Error:', response.error);
}

// Call with custom retry options
const response = await serviceCommunicator.call(
  'analytics-service',
  {
    method: 'POST',
    path: '/analytics/track/view',
    body: { job_id: 123 },
  },
  {
    maxRetries: 5,
    retryDelay: 2000,
    backoffMultiplier: 2,
  }
);

// Broadcast to multiple services
const results = await serviceCommunicator.broadcast(
  ['auth-service', 'jobs-service', 'analytics-service'],
  {
    method: 'POST',
    path: '/health-check',
  }
);

// Call with fallback
const response = await serviceCommunicator.callWithFallback(
  'primary-service',
  'backup-service',
  {
    method: 'GET',
    path: '/data',
  }
);
```

### Retry Strategy

```typescript
// Default retry options
{
  maxRetries: 3,
  retryDelay: 1000,        // 1 second
  backoffMultiplier: 2,    // Exponential backoff
}

// Retry delays:
// Attempt 1: 1000ms
// Attempt 2: 2000ms
// Attempt 3: 4000ms
```

---

## Health Monitoring

### Service Health

Each service reports its health status:

```typescript
// Service statuses
type ServiceStatus = 'healthy' | 'unhealthy' | 'starting' | 'stopping';
```

### Health Check Endpoints

```bash
# Overall system health
GET /health

# Gateway health
GET /gateway/health

# Service-specific health
GET /gateway/services/:name
```

### Monitoring Dashboard

```bash
# Get all statistics
GET /gateway/stats

Response:
{
  "data": {
    "services": {
      "total": 4,
      "healthy": 4,
      "unhealthy": 0,
      "starting": 0,
      "stopping": 0
    },
    "circuit_breakers": {
      "total": 4,
      "by_state": {
        "open": 0,
        "half_open": 0,
        "closed": 4
      }
    },
    "timestamp": "2026-04-22T14:00:00.000Z"
  }
}
```

---

## Migration Path

### From Modular Monolith to Microservices

**Step 1: Current State (Modular Monolith)**
- All services in one process
- Shared database and resources
- Internal service communication

**Step 2: Prepare for Split**
- ✅ Service boundaries defined
- ✅ Service registry implemented
- ✅ Circuit breakers in place
- ✅ Health monitoring active
- ⏳ Add service-specific databases
- ⏳ Implement message queue (RabbitMQ/Kafka)

**Step 3: Extract First Service**
- Choose least dependent service (e.g., Analytics)
- Deploy as separate process
- Update service registry with HTTP endpoint
- Test communication via HTTP/gRPC
- Monitor performance and errors

**Step 4: Extract Remaining Services**
- Extract one service at a time
- Update inter-service communication
- Implement API Gateway routing
- Add load balancing

**Step 5: Full Microservices**
- All services deployed independently
- Service mesh (Istio/Linkerd)
- Distributed tracing (Jaeger)
- Centralized logging (ELK stack)
- Container orchestration (Kubernetes)

### Migration Checklist

- [ ] Service-specific databases
- [ ] Message queue for async communication
- [ ] API Gateway with routing
- [ ] Service discovery (Consul/Eureka)
- [ ] Distributed tracing
- [ ] Centralized logging
- [ ] Container images (Docker)
- [ ] Orchestration (Kubernetes)
- [ ] Service mesh (optional)
- [ ] CI/CD pipelines per service

---

## Best Practices

### Service Design

✅ **DO:**
- Keep services focused (single responsibility)
- Define clear service boundaries
- Use service registry for discovery
- Implement health checks
- Use circuit breakers for fault tolerance
- Monitor service health continuously
- Version your services
- Document service APIs

❌ **DON'T:**
- Create too many small services (nano-services)
- Share databases between services
- Make synchronous calls for everything
- Ignore circuit breaker states
- Skip health monitoring
- Deploy without testing service communication

### Error Handling

```typescript
// Always handle service failures gracefully
try {
  const result = await serviceCommunicator.call('service-name', request);
  
  if (!result.success) {
    // Handle service error
    logger.error('Service call failed', result.error);
    // Return fallback data or error response
  }
  
  return result.data;
} catch (error) {
  // Handle circuit breaker or network errors
  logger.error('Service unavailable', error);
  // Return cached data or error response
}
```

### Monitoring

```typescript
// Log all service calls
logger.info('Calling service', {
  service: 'jobs-service',
  method: 'GET',
  path: '/jobs/123',
});

// Track circuit breaker state changes
logger.warn('Circuit breaker opened', {
  service: 'jobs-service',
  failures: 5,
});

// Monitor service health
logger.info('Service health check', {
  service: 'auth-service',
  status: 'healthy',
});
```

---

## Troubleshooting

### Service Not Responding

**Problem:** Service calls timing out

**Solutions:**
1. Check service health: `GET /gateway/services/:name`
2. Check circuit breaker: `GET /gateway/circuit-breakers`
3. Reset circuit breaker: `POST /gateway/circuit-breakers/:service/reset`
4. Check service logs
5. Verify database connection

### Circuit Breaker Stuck Open

**Problem:** Circuit breaker won't close

**Solutions:**
1. Check service health
2. Fix underlying service issue
3. Reset circuit breaker manually
4. Adjust circuit breaker thresholds

### Service Registration Failed

**Problem:** Service not appearing in registry

**Solutions:**
1. Check service module initialization
2. Verify service registration code
3. Check for errors in startup logs
4. Restart application

---

## Performance Considerations

### Latency

- **Modular Monolith:** ~1-10ms (in-process calls)
- **Microservices:** ~50-200ms (network calls)

### Throughput

- **Modular Monolith:** Higher (no network overhead)
- **Microservices:** Lower but scalable per service

### Resource Usage

- **Modular Monolith:** Single process, shared resources
- **Microservices:** Multiple processes, isolated resources

---

## Next Steps

1. **Add Message Queue** - RabbitMQ/Kafka for async communication
2. **Service-Specific Databases** - Separate DB per service
3. **API Gateway Enhancement** - Add rate limiting, authentication
4. **Distributed Tracing** - Jaeger/Zipkin integration
5. **Container Deployment** - Docker + Kubernetes
6. **Service Mesh** - Istio/Linkerd for advanced routing

---

*Last updated: 2026-04-22*  
*Phase: 3.4 - Microservices Architecture*
