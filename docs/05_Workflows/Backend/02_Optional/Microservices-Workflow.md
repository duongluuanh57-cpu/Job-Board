# 🏗️ Microservices Architecture Workflow

> **Category:** Optional Workflow (Theo feature)  
> **Purpose:** Service patterns và architecture  
> **When to use:** Khi cần tổ chức code theo service boundaries

---

## 📋 Architecture Overview

```yaml
microservices_architecture:
  pattern: Modular Monolith
  description: Single deployment with clear service boundaries
  
service_modules:
  - auth_service: Authentication and user management
  - jobs_service: Job postings and applications
  - notifications_service: Real-time notifications
  - analytics_service: Search and analytics
```

---

## 🚀 Quick Integration - Service Registry

```typescript
import { serviceRegistry } from '../services/service-registry';

// Register service on startup
serviceRegistry.register({
  name: 'auth-service',
  version: '1.0.0',
  status: 'starting',
  metadata: {
    description: 'Authentication service',
    endpoints: ['/users', '/admin']
  }
});

// Update status after initialization
serviceRegistry.updateStatus('auth-service', 'healthy');
```

---

## 🔒 Quick Integration - Circuit Breaker

```typescript
import { circuitBreakerManager } from '../services/circuit-breaker';

// Get circuit breaker for a service
const breaker = circuitBreakerManager.getBreaker('jobs-service', {
  failureThreshold: 5,      // Open after 5 failures
  successThreshold: 2,       // Close after 2 successes
  timeout: 3000,             // Request timeout (3s)
  resetTimeout: 60000        // Try again after 60s
});

// Execute with circuit breaker protection
try {
  const result = await breaker.execute(async () => {
    return await jobService.getById(123);
  });
} catch (error) {
  // Circuit is OPEN or request failed
  logger.error('Service unavailable', error);
  return { error: 'Service temporarily unavailable' };
}
```

---

## 📡 Quick Integration - Service Communication

```typescript
import { serviceCommunicator } from '../services/service-communicator';

// Call another service
const response = await serviceCommunicator.call('jobs-service', {
  method: 'GET',
  path: '/jobs/123',
  headers: { 'Authorization': `Bearer ${token}` }
});

if (response.success) {
  console.log('Job data:', response.data);
} else {
  console.error('Error:', response.error);
}
```

---

## 🌐 API Gateway Endpoints

```yaml
gateway_endpoints:
  - GET /gateway/services              # List all services
  - GET /gateway/services/:name        # Get service info
  - GET /gateway/health                # Gateway health
  - GET /gateway/circuit-breakers      # Circuit breaker status
  - POST /gateway/circuit-breakers/:service/reset  # Reset breaker
  - GET /gateway/stats                 # Gateway statistics
```

---

## ✅ Testing Checklist

### Service Registry
- [ ] Services register on startup
- [ ] Service status updates correctly
- [ ] Health checks run automatically
- [ ] Service discovery works

### Circuit Breaker
- [ ] Circuit opens after threshold failures
- [ ] Circuit closes after successful requests
- [ ] Half-open state works correctly
- [ ] Reset functionality works

### Service Communication
- [ ] Service calls succeed
- [ ] Retry logic works with exponential backoff
- [ ] Circuit breaker integration works
- [ ] Fallback mechanism works

---

## 📚 Complete Documentation

For complete implementation details, see:
- **[[03_Backend/01_Architecture/Architecture|Architecture Guide]]** - Complete documentation
- **[[03_Backend/01_Architecture/API|API Reference]]** - Gateway endpoints and usage
- **[[03_Backend/01_Architecture/Architecture|Circuit Breaker Pattern]]** - Fault tolerance patterns

---

*Category: Optional | When to use: Service boundaries | Status: Complete*
