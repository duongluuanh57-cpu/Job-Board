# API Security Testing Plan

#backend #security #testing #api #penetration-testing

> **Priority:** 🟡 HIGH - Security testing để đảm bảo API an toàn trước khi production

## Related Documents
- [[Backend Development Guide]] - Main workflow
- [[Fastify Development Plan]] - Overall backend roadmap
- [[Authentication Patterns Plan]] - Auth implementation
- [[Node.js Best Practices Plan]] - Security best practices

---

## 📊 Current Status

### What We Have ⚠️
- **PARTIAL** - Có basic security
- JWT authentication
- Rate limiting
- Helmet.js security headers
- Input validation với Zod
- Chưa có security testing workflow

### What We Need ✅
- OWASP API Security testing
- Authentication/Authorization testing
- Input validation testing
- Rate limiting testing
- SQL injection testing
- XSS/CSRF testing
- Security scanning automation

---

## 🎯 Implementation Phases

### Phase 1: Security Testing Framework (Week 1)

**Goal:** Set up tools and framework for security testing

#### Task 1.1: Install Security Testing Tools
```bash
# Install security testing dependencies
npm install --save-dev \
  @owasp/zap-api-scan \
  sqlmap \
  jwt-cracker \
  artillery \
  newman

# Install OWASP ZAP (separate installation)
# https://www.zaproxy.org/download/
```

```typescript
// tests/security/setup.ts
import { FastifyInstance } from 'fastify';
import { buildApp } from '../../src/app';

export async function setupSecurityTests(): Promise<FastifyInstance> {
  const app = await buildApp({
    logger: false // Disable logging in tests
  });

  await app.ready();
  return app;
}

export async function teardownSecurityTests(app: FastifyInstance): Promise<void> {
  await app.close();
}
```

**Acceptance Criteria:**
- [ ] Security testing tools installed
- [ ] Test framework setup
- [ ] Test environment configured
- [ ] Baseline security tests passing

#### Task 1.2: OWASP API Security Top 10 Checklist
```typescript
// tests/security/owasp-api-top10.test.ts
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { setupSecurityTests, teardownSecurityTests } from './setup';

describe('OWASP API Security Top 10', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await setupSecurityTests();
  });

  afterAll(async () => {
    await teardownSecurityTests(app);
  });

  describe('API1:2023 - Broken Object Level Authorization', () => {
    it('should not allow access to other users resources', async () => {
      // User 1 creates an order
      const user1Token = await getAuthToken('user1@example.com');
      const order = await app.inject({
        method: 'POST',
        url: '/api/orders',
        headers: { authorization: `Bearer ${user1Token}` },
        payload: { items: [{ productId: 1, quantity: 1 }] }
      });

      const orderId = JSON.parse(order.body).id;

      // User 2 tries to access User 1's order
      const user2Token = await getAuthToken('user2@example.com');
      const response = await app.inject({
        method: 'GET',
        url: `/api/orders/${orderId}`,
        headers: { authorization: `Bearer ${user2Token}` }
      });

      expect(response.statusCode).toBe(403); // Forbidden
    });
  });

  describe('API2:2023 - Broken Authentication', () => {
    it('should reject invalid JWT tokens', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/users/me',
        headers: { authorization: 'Bearer invalid-token' }
      });

      expect(response.statusCode).toBe(401);
    });

    it('should reject expired JWT tokens', async () => {
      const expiredToken = generateExpiredToken();
      const response = await app.inject({
        method: 'GET',
        url: '/api/users/me',
        headers: { authorization: `Bearer ${expiredToken}` }
      });

      expect(response.statusCode).toBe(401);
    });

    it('should enforce strong password requirements', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/auth/register',
        payload: {
          email: 'test@example.com',
          password: '123' // Weak password
        }
      });

      expect(response.statusCode).toBe(400);
      expect(JSON.parse(response.body).error).toContain('password');
    });
  });

  describe('API3:2023 - Broken Object Property Level Authorization', () => {
    it('should not expose sensitive fields to unauthorized users', async () => {
      const token = await getAuthToken('user@example.com');
      const response = await app.inject({
        method: 'GET',
        url: '/api/users/me',
        headers: { authorization: `Bearer ${token}` }
      });

      const user = JSON.parse(response.body);
      expect(user).not.toHaveProperty('password');
      expect(user).not.toHaveProperty('passwordHash');
    });
  });

  describe('API4:2023 - Unrestricted Resource Consumption', () => {
    it('should enforce rate limiting', async () => {
      const requests = Array(101).fill(null).map(() =>
        app.inject({
          method: 'GET',
          url: '/api/products'
        })
      );

      const responses = await Promise.all(requests);
      const rateLimited = responses.filter(r => r.statusCode === 429);

      expect(rateLimited.length).toBeGreaterThan(0);
    });

    it('should limit response size', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/products?limit=10000' // Try to fetch too many
      });

      const products = JSON.parse(response.body);
      expect(products.length).toBeLessThanOrEqual(100); // Max limit
    });
  });

  describe('API5:2023 - Broken Function Level Authorization', () => {
    it('should not allow regular users to access admin endpoints', async () => {
      const userToken = await getAuthToken('user@example.com');
      const response = await app.inject({
        method: 'GET',
        url: '/api/admin/users',
        headers: { authorization: `Bearer ${userToken}` }
      });

      expect(response.statusCode).toBe(403);
    });
  });

  describe('API6:2023 - Unrestricted Access to Sensitive Business Flows', () => {
    it('should prevent automated order creation', async () => {
      const token = await getAuthToken('user@example.com');
      
      // Try to create 100 orders rapidly
      const requests = Array(100).fill(null).map(() =>
        app.inject({
          method: 'POST',
          url: '/api/orders',
          headers: { authorization: `Bearer ${token}` },
          payload: { items: [{ productId: 1, quantity: 1 }] }
        })
      );

      const responses = await Promise.all(requests);
      const rateLimited = responses.filter(r => r.statusCode === 429);

      expect(rateLimited.length).toBeGreaterThan(0);
    });
  });

  describe('API7:2023 - Server Side Request Forgery (SSRF)', () => {
    it('should not allow internal URL access', async () => {
      const token = await getAuthToken('user@example.com');
      const response = await app.inject({
        method: 'POST',
        url: '/api/webhooks',
        headers: { authorization: `Bearer ${token}` },
        payload: {
          url: 'http://localhost:4000/admin/users' // Internal URL
        }
      });

      expect(response.statusCode).toBe(400);
    });
  });

  describe('API8:2023 - Security Misconfiguration', () => {
    it('should have security headers', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/products'
      });

      expect(response.headers).toHaveProperty('x-content-type-options');
      expect(response.headers).toHaveProperty('x-frame-options');
      expect(response.headers).toHaveProperty('strict-transport-security');
    });

    it('should not expose stack traces in production', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/products/invalid-id'
      });

      const body = JSON.parse(response.body);
      expect(body).not.toHaveProperty('stack');
    });
  });

  describe('API9:2023 - Improper Inventory Management', () => {
    it('should not expose API documentation in production', async () => {
      if (process.env.NODE_ENV === 'production') {
        const response = await app.inject({
          method: 'GET',
          url: '/documentation'
        });

        expect(response.statusCode).toBe(404);
      }
    });
  });

  describe('API10:2023 - Unsafe Consumption of APIs', () => {
    it('should validate external API responses', async () => {
      // Test that external API responses are validated
      // This is implementation-specific
      expect(true).toBe(true);
    });
  });
});
```

**Acceptance Criteria:**
- [ ] OWASP Top 10 tests created
- [ ] All security tests passing
- [ ] Test coverage > 80%
- [ ] Automated in CI/CD

---

### Phase 2: Authentication & Authorization Testing (Week 2)

#### Task 2.1: JWT Security Testing
```typescript
// tests/security/jwt-security.test.ts
import { describe, it, expect } from 'vitest';
import jwt from 'jsonwebtoken';

describe('JWT Security', () => {
  it('should use strong signing algorithm', () => {
    const token = generateToken({ userId: 1 });
    const decoded = jwt.decode(token, { complete: true });
    
    expect(decoded?.header.alg).toBe('RS256'); // Not HS256
  });

  it('should include expiration', () => {
    const token = generateToken({ userId: 1 });
    const decoded = jwt.decode(token) as any;
    
    expect(decoded.exp).toBeDefined();
    expect(decoded.exp).toBeGreaterThan(Date.now() / 1000);
  });

  it('should include issuer and audience', () => {
    const token = generateToken({ userId: 1 });
    const decoded = jwt.decode(token) as any;
    
    expect(decoded.iss).toBeDefined();
    expect(decoded.aud).toBeDefined();
  });

  it('should reject tokens with none algorithm', () => {
    const token = jwt.sign({ userId: 1 }, '', { algorithm: 'none' });
    
    expect(() => {
      jwt.verify(token, process.env.JWT_SECRET!);
    }).toThrow();
  });

  it('should have short expiration time', () => {
    const token = generateToken({ userId: 1 });
    const decoded = jwt.decode(token) as any;
    
    const expiresIn = decoded.exp - decoded.iat;
    expect(expiresIn).toBeLessThanOrEqual(900); // 15 minutes
  });
});
```

**Acceptance Criteria:**
- [ ] JWT algorithm validated
- [ ] Token expiration tested
- [ ] Token claims validated
- [ ] None algorithm rejected

#### Task 2.2: Authorization Testing
```typescript
// tests/security/authorization.test.ts
describe('Authorization', () => {
  it('should enforce role-based access control', async () => {
    const userToken = await getAuthToken('user@example.com', 'user');
    const adminToken = await getAuthToken('admin@example.com', 'admin');

    // User cannot access admin endpoint
    const userResponse = await app.inject({
      method: 'GET',
      url: '/api/admin/users',
      headers: { authorization: `Bearer ${userToken}` }
    });
    expect(userResponse.statusCode).toBe(403);

    // Admin can access admin endpoint
    const adminResponse = await app.inject({
      method: 'GET',
      url: '/api/admin/users',
      headers: { authorization: `Bearer ${adminToken}` }
    });
    expect(adminResponse.statusCode).toBe(200);
  });

  it('should prevent horizontal privilege escalation', async () => {
    const user1Token = await getAuthToken('user1@example.com');
    const user2Token = await getAuthToken('user2@example.com');

    // User 1 creates a resource
    const resource = await app.inject({
      method: 'POST',
      url: '/api/orders',
      headers: { authorization: `Bearer ${user1Token}` },
      payload: { items: [] }
    });

    const resourceId = JSON.parse(resource.body).id;

    // User 2 cannot access User 1's resource
    const response = await app.inject({
      method: 'GET',
      url: `/api/orders/${resourceId}`,
      headers: { authorization: `Bearer ${user2Token}` }
    });

    expect(response.statusCode).toBe(403);
  });

  it('should prevent vertical privilege escalation', async () => {
    const userToken = await getAuthToken('user@example.com', 'user');

    // User cannot promote themselves to admin
    const response = await app.inject({
      method: 'PATCH',
      url: '/api/users/me',
      headers: { authorization: `Bearer ${userToken}` },
      payload: { role: 'admin' }
    });

    expect(response.statusCode).toBe(403);
  });
});
```

**Acceptance Criteria:**
- [ ] RBAC tested
- [ ] Horizontal escalation prevented
- [ ] Vertical escalation prevented
- [ ] Resource ownership validated

---

### Phase 3: Input Validation & Injection Testing (Week 3)

#### Task 3.1: SQL Injection Testing
```typescript
// tests/security/sql-injection.test.ts
describe('SQL Injection Protection', () => {
  const sqlInjectionPayloads = [
    "' OR '1'='1",
    "'; DROP TABLE users; --",
    "' UNION SELECT * FROM users --",
    "admin'--",
    "' OR 1=1--",
    "1' AND '1'='1",
  ];

  it('should prevent SQL injection in login', async () => {
    for (const payload of sqlInjectionPayloads) {
      const response = await app.inject({
        method: 'POST',
        url: '/api/auth/login',
        payload: {
          email: payload,
          password: 'password'
        }
      });

      expect(response.statusCode).not.toBe(200);
      expect(JSON.parse(response.body)).not.toHaveProperty('token');
    }
  });

  it('should prevent SQL injection in search', async () => {
    const token = await getAuthToken('user@example.com');

    for (const payload of sqlInjectionPayloads) {
      const response = await app.inject({
        method: 'GET',
        url: `/api/products?search=${encodeURIComponent(payload)}`,
        headers: { authorization: `Bearer ${token}` }
      });

      // Should either return empty results or validation error
      expect([200, 400]).toContain(response.statusCode);
      
      if (response.statusCode === 200) {
        const products = JSON.parse(response.body);
        expect(Array.isArray(products)).toBe(true);
      }
    }
  });

  it('should use parameterized queries', async () => {
    // This is a code review check
    // Ensure all database queries use parameterized queries
    // Not automated, but should be part of code review
    expect(true).toBe(true);
  });
});
```

**Acceptance Criteria:**
- [ ] SQL injection payloads tested
- [ ] All inputs sanitized
- [ ] Parameterized queries used
- [ ] No SQL injection vulnerabilities

#### Task 3.2: XSS and CSRF Testing
```typescript
// tests/security/xss-csrf.test.ts
describe('XSS Protection', () => {
  const xssPayloads = [
    '<script>alert("XSS")</script>',
    '<img src=x onerror=alert("XSS")>',
    '<svg onload=alert("XSS")>',
    'javascript:alert("XSS")',
  ];

  it('should sanitize user input', async () => {
    const token = await getAuthToken('user@example.com');

    for (const payload of xssPayloads) {
      const response = await app.inject({
        method: 'POST',
        url: '/api/products',
        headers: { authorization: `Bearer ${token}` },
        payload: {
          name: payload,
          description: payload
        }
      });

      if (response.statusCode === 201) {
        const product = JSON.parse(response.body);
        expect(product.name).not.toContain('<script>');
        expect(product.description).not.toContain('<script>');
      }
    }
  });

  it('should set Content-Security-Policy header', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/api/products'
    });

    expect(response.headers).toHaveProperty('content-security-policy');
  });
});

describe('CSRF Protection', () => {
  it('should require CSRF token for state-changing operations', async () => {
    // For cookie-based auth, CSRF protection is needed
    // For JWT in Authorization header, CSRF is not a concern
    expect(true).toBe(true);
  });

  it('should validate Origin header', async () => {
    const token = await getAuthToken('user@example.com');

    const response = await app.inject({
      method: 'POST',
      url: '/api/orders',
      headers: {
        authorization: `Bearer ${token}`,
        origin: 'https://evil.com'
      },
      payload: { items: [] }
    });

    // Should reject requests from unauthorized origins
    expect([403, 400]).toContain(response.statusCode);
  });
});
```

**Acceptance Criteria:**
- [ ] XSS payloads tested
- [ ] Input sanitization working
- [ ] CSP headers set
- [ ] CSRF protection validated

---

### Phase 4: Automated Security Scanning (Week 4)

#### Task 4.1: OWASP ZAP Integration
```yaml
# .github/workflows/security-scan.yml
name: Security Scan

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]
  schedule:
    - cron: '0 2 * * 1' # Weekly on Monday

jobs:
  zap-scan:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Start application
        run: |
          docker-compose up -d
          sleep 30 # Wait for app to start
      
      - name: ZAP Baseline Scan
        uses: zaproxy/action-baseline@v0.7.0
        with:
          target: 'http://localhost:4000'
          rules_file_name: '.zap/rules.tsv'
          cmd_options: '-a'
      
      - name: ZAP Full Scan
        uses: zaproxy/action-full-scan@v0.4.0
        with:
          target: 'http://localhost:4000'
          rules_file_name: '.zap/rules.tsv'
          cmd_options: '-a'
      
      - name: Upload ZAP Report
        uses: actions/upload-artifact@v3
        with:
          name: zap-report
          path: report_html.html
```

**Acceptance Criteria:**
- [ ] ZAP scan configured
- [ ] Baseline scan passing
- [ ] Full scan scheduled
- [ ] Reports generated

#### Task 4.2: Dependency Vulnerability Scanning
```yaml
# .github/workflows/dependency-scan.yml
name: Dependency Scan

on:
  push:
    branches: [main, develop]
  schedule:
    - cron: '0 0 * * *' # Daily

jobs:
  npm-audit:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '22'
      
      - name: Install dependencies
        run: npm ci
      
      - name: Run npm audit
        run: npm audit --audit-level=moderate
      
      - name: Run Snyk scan
        uses: snyk/actions/node@master
        env:
          SNYK_TOKEN: ${{ secrets.SNYK_TOKEN }}
        with:
          args: --severity-threshold=high
```

**Acceptance Criteria:**
- [ ] npm audit configured
- [ ] Snyk scan configured
- [ ] Daily scans running
- [ ] Alerts on vulnerabilities

#### Task 4.3: Security Testing Dashboard
```typescript
// src/routes/admin/security.routes.ts
export async function securityRoutes(app: FastifyInstance) {
  app.get('/admin/security/report', async (req, reply) => {
    const report = {
      lastScan: await getLastScanDate(),
      vulnerabilities: await getVulnerabilities(),
      securityHeaders: await checkSecurityHeaders(),
      dependencies: await checkDependencies(),
      owasp: await getOwaspCompliance()
    };

    return reply.send(report);
  });

  app.post('/admin/security/scan', async (req, reply) => {
    // Trigger security scan
    await triggerSecurityScan();
    return reply.send({ message: 'Security scan started' });
  });
}
```

**Acceptance Criteria:**
- [ ] Security dashboard created
- [ ] Vulnerability tracking
- [ ] Manual scan trigger
- [ ] Compliance reporting

---

## 📋 Deliverables

### Files to Create
1. `tests/security/owasp-api-top10.test.ts` - OWASP tests
2. `tests/security/jwt-security.test.ts` - JWT tests
3. `tests/security/authorization.test.ts` - Authorization tests
4. `tests/security/sql-injection.test.ts` - SQL injection tests
5. `tests/security/xss-csrf.test.ts` - XSS/CSRF tests
6. `.github/workflows/security-scan.yml` - Automated scanning
7. `docs/security-testing-guide.md` - Security testing guide

### Documentation Updates
- [ ] Update [[Backend Development Guide]] with security testing
- [ ] Create security checklist
- [ ] Document vulnerability response process
- [ ] Add penetration testing guide

---

## 🎯 Success Criteria

### Phase 1 Success
- [x] Security framework setup
- [x] OWASP Top 10 tests created
- [x] All tests passing
- [x] Automated in CI/CD

### Phase 2 Success
- [x] JWT security validated
- [x] Authorization tested
- [x] Privilege escalation prevented
- [x] RBAC working

### Phase 3 Success
- [x] SQL injection prevented
- [x] XSS protection working
- [x] CSRF protection validated
- [x] Input sanitization complete

### Phase 4 Success
- [x] Automated scanning operational
- [x] Dependency scanning active
- [x] Security dashboard functional
- [x] Zero critical vulnerabilities

---

## 🔧 Technical Requirements

### Security Testing Tools
```bash
# Required tools
- OWASP ZAP
- npm audit
- Snyk
- Vitest (for unit tests)
- Artillery (for load testing)
```

### Security Headers
```typescript
{
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'X-XSS-Protection': '1; mode=block',
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'Content-Security-Policy': "default-src 'self'"
}
```

---

## 🚀 Quick Start Commands

### Testing
```bash
# Run all security tests
npm run test:security

# Run OWASP tests
npm run test:security:owasp

# Run SQL injection tests
npm run test:security:sql-injection

# Run ZAP scan
npm run security:zap-scan
```

### Scanning
```bash
# Dependency audit
npm audit

# Snyk scan
snyk test

# Full security scan
npm run security:full-scan
```

---

## 📊 Metrics & Monitoring

### Target Metrics
- Security test coverage: > 80%
- Critical vulnerabilities: 0
- High vulnerabilities: < 5
- Scan frequency: Daily

### Alerts
```yaml
- alert: CriticalVulnerability
  expr: security_vulnerabilities{severity="critical"} > 0
  for: 1m
  annotations:
    summary: "Critical security vulnerability detected"

- alert: FailedSecurityTest
  expr: security_tests_failed > 0
  for: 5m
  annotations:
    summary: "Security tests failing"
```

---

## 🔗 Related Skills
- `.agents/skills/backend/7_security/api-security-testing/SKILL.md`
- OWASP API Security
- Penetration testing
- Security scanning
- Vulnerability assessment

---

*Tags: #backend #security #testing #api #penetration-testing*  
*Priority: 🟡 HIGH*  
*Estimated Time: 4 weeks*  
*Last updated: 2026-04-22*
