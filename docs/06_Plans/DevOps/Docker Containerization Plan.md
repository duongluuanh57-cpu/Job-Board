# Docker Containerization Plan

#backend #devops #docker #containerization #deployment

> **Priority:** 🔴 CRITICAL - Không có containerization là vấn đề lớn cho production deployment

## Related Documents
- [[Backend Development Guide]] - Main workflow
- [[Setup Guide]] - Development environment
- [[Fastify Development Plan]] - Overall backend roadmap

---

## 📊 Current Status

### What We Have ❌
- **NOTHING** - Không có Dockerfile, docker-compose, hoặc container config
- Có folder `k8s/` với Prometheus configs nhưng không có base image
- Deployment hiện tại: Manual hoặc PM2

### What We Need ✅
- Multi-stage Dockerfile cho production
- docker-compose.yml cho local development
- .dockerignore file
- Container optimization
- Security best practices
- K8s deployment manifests

---

## 🎯 Implementation Phases

### Phase 1: Basic Containerization (Week 1)

**Goal:** Get application running in Docker container

#### Task 1.1: Create Dockerfile
```dockerfile
# Multi-stage build for Node.js + TypeScript
FROM node:22-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci

# Copy source code
COPY . .

# Build TypeScript
RUN npm run build

# Production stage
FROM node:22-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install production dependencies only
RUN npm ci --only=production

# Copy built files from builder
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/migrations ./migrations

# Create non-root user
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001

# Change ownership
RUN chown -R nodejs:nodejs /app

# Switch to non-root user
USER nodejs

# Expose port
EXPOSE 4000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "require('http').get('http://localhost:4000/health', (r) => {process.exit(r.statusCode === 200 ? 0 : 1)})"

# Start application
CMD ["node", "dist/index.js"]
```

**Acceptance Criteria:**
- [ ] Dockerfile builds successfully
- [ ] Image size < 200MB
- [ ] Application starts in container
- [ ] Health check passes
- [ ] Non-root user execution

#### Task 1.2: Create .dockerignore
```
node_modules
npm-debug.log
dist
coverage
.env
.env.*
!.env.example
*.md
!README.md
.git
.gitignore
tests
*.test.ts
vitest.config.ts
tsconfig.json
eslint.config.js
.vscode
.idea
```

**Acceptance Criteria:**
- [ ] Build context size reduced by 80%+
- [ ] No sensitive files in image
- [ ] Build time improved

#### Task 1.3: Create docker-compose.yml for Development
```yaml
version: '3.8'

services:
  backend-api:
    build:
      context: .
      dockerfile: Dockerfile
      target: builder
    container_name: backend-api-dev
    ports:
      - "4000:4000"
    environment:
      - NODE_ENV=development
      - DB_HOST=mysql
      - DB_PORT=3306
      - DB_USER=backend_user
      - DB_PASSWORD=backend_password
      - DB_NAME=backend_api
      - JWT_SECRET=dev-secret-change-in-production
    volumes:
      - ./src:/app/src
      - ./migrations:/app/migrations
    depends_on:
      mysql:
        condition: service_healthy
    command: npm run dev
    networks:
      - backend-network

  mysql:
    image: mysql:8.0
    container_name: backend-mysql
    environment:
      - MYSQL_ROOT_PASSWORD=root_password
      - MYSQL_DATABASE=backend_api
      - MYSQL_USER=backend_user
      - MYSQL_PASSWORD=backend_password
    ports:
      - "3306:3306"
    volumes:
      - mysql-data:/var/lib/mysql
      - ./migrations:/docker-entrypoint-initdb.d
    healthcheck:
      test: ["CMD", "mysqladmin", "ping", "-h", "localhost"]
      interval: 10s
      timeout: 5s
      retries: 5
    networks:
      - backend-network

  prometheus:
    image: prom/prometheus:latest
    container_name: backend-prometheus
    ports:
      - "9090:9090"
    volumes:
      - ./k8s/prometheus-rules.yaml:/etc/prometheus/prometheus.yml
      - prometheus-data:/prometheus
    command:
      - '--config.file=/etc/prometheus/prometheus.yml'
      - '--storage.tsdb.path=/prometheus'
    networks:
      - backend-network

volumes:
  mysql-data:
  prometheus-data:

networks:
  backend-network:
    driver: bridge
```

**Acceptance Criteria:**
- [ ] All services start successfully
- [ ] Backend connects to MySQL
- [ ] Hot reload works in development
- [ ] Prometheus scrapes metrics
- [ ] Data persists across restarts

---

### Phase 2: Optimization (Week 2)

#### Task 2.1: Multi-Stage Build Optimization
- [ ] Separate build and runtime stages
- [ ] Use alpine base images
- [ ] Minimize layer count
- [ ] Leverage build cache
- [ ] Target image size < 150MB

#### Task 2.2: Build Performance
- [ ] Add .dockerignore optimizations
- [ ] Use npm ci instead of npm install
- [ ] Cache node_modules layer
- [ ] Parallel stage execution
- [ ] Build time < 2 minutes

#### Task 2.3: Runtime Optimization
- [ ] Remove dev dependencies from production
- [ ] Optimize Node.js flags
- [ ] Configure memory limits
- [ ] Set proper restart policies

---

### Phase 3: Security Hardening (Week 3)

#### Task 3.1: Image Security
- [ ] Run as non-root user (nodejs:1001)
- [ ] Use official base images only
- [ ] Pin specific image versions (no :latest)
- [ ] Scan for vulnerabilities (Trivy/Snyk)
- [ ] Remove unnecessary packages

#### Task 3.2: Runtime Security
- [ ] Read-only root filesystem
- [ ] Drop unnecessary capabilities
- [ ] Set resource limits (CPU, memory)
- [ ] Network policies
- [ ] Secrets management (not in image)

#### Task 3.3: Security Scanning
```bash
# Add to CI/CD pipeline
docker scan backend-api:latest
trivy image backend-api:latest
snyk container test backend-api:latest
```

**Acceptance Criteria:**
- [ ] Zero critical vulnerabilities
- [ ] Security scan passes
- [ ] Non-root execution verified
- [ ] Secrets not in image

---

### Phase 4: Production Deployment (Week 4)

#### Task 4.1: Production Dockerfile
```dockerfile
# Production-optimized Dockerfile
FROM node:22-alpine AS builder
# ... build stage

FROM node:22-alpine AS production
WORKDIR /app

# Install dumb-init for proper signal handling
RUN apk add --no-cache dumb-init

# Copy production files
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package*.json ./

# Security: non-root user
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001 && \
    chown -R nodejs:nodejs /app

USER nodejs

EXPOSE 4000

HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD node -e "require('http').get('http://localhost:4000/health', (r) => {process.exit(r.statusCode === 200 ? 0 : 1)})"

# Use dumb-init for proper signal handling
ENTRYPOINT ["dumb-init", "--"]
CMD ["node", "dist/index.js"]
```

#### Task 4.2: Kubernetes Manifests
```yaml
# k8s/deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: backend-api
  labels:
    app: backend-api
spec:
  replicas: 3
  selector:
    matchLabels:
      app: backend-api
  template:
    metadata:
      labels:
        app: backend-api
    spec:
      containers:
      - name: backend-api
        image: backend-api:latest
        ports:
        - containerPort: 4000
        env:
        - name: NODE_ENV
          value: "production"
        - name: DB_HOST
          valueFrom:
            secretKeyRef:
              name: backend-secrets
              key: db-host
        resources:
          requests:
            memory: "256Mi"
            cpu: "250m"
          limits:
            memory: "512Mi"
            cpu: "500m"
        livenessProbe:
          httpGet:
            path: /health
            port: 4000
          initialDelaySeconds: 10
          periodSeconds: 30
        readinessProbe:
          httpGet:
            path: /health
            port: 4000
          initialDelaySeconds: 5
          periodSeconds: 10
```

#### Task 4.3: CI/CD Integration
```yaml
# .github/workflows/docker-build.yml
name: Docker Build and Push

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Set up Docker Buildx
        uses: docker/setup-buildx-action@v2
      
      - name: Login to Docker Hub
        uses: docker/login-action@v2
        with:
          username: ${{ secrets.DOCKER_USERNAME }}
          password: ${{ secrets.DOCKER_PASSWORD }}
      
      - name: Build and push
        uses: docker/build-push-action@v4
        with:
          context: .
          push: true
          tags: |
            backend-api:latest
            backend-api:${{ github.sha }}
          cache-from: type=registry,ref=backend-api:buildcache
          cache-to: type=registry,ref=backend-api:buildcache,mode=max
      
      - name: Run Trivy vulnerability scanner
        uses: aquasecurity/trivy-action@master
        with:
          image-ref: backend-api:latest
          format: 'sarif'
          output: 'trivy-results.sarif'
      
      - name: Upload Trivy results to GitHub Security
        uses: github/codeql-action/upload-sarif@v2
        with:
          sarif_file: 'trivy-results.sarif'
```

**Acceptance Criteria:**
- [ ] Production image builds successfully
- [ ] K8s deployment works
- [ ] CI/CD pipeline passes
- [ ] Auto-scaling configured
- [ ] Zero-downtime deployments

---

## 📋 Deliverables

### Files to Create
1. `Dockerfile` - Multi-stage production build
2. `Dockerfile.dev` - Development build (optional)
3. `.dockerignore` - Build context optimization
4. `docker-compose.yml` - Local development stack
5. `docker-compose.prod.yml` - Production stack (optional)
6. `k8s/deployment.yaml` - K8s deployment manifest
7. `k8s/service.yaml` - K8s service manifest
8. `k8s/configmap.yaml` - Configuration
9. `k8s/secrets.yaml.example` - Secrets template
10. `.github/workflows/docker-build.yml` - CI/CD pipeline

### Documentation Updates
- [ ] Update [[Setup Guide]] with Docker instructions
- [ ] Add Docker section to [[Backend Development Guide]]
- [ ] Create Docker troubleshooting guide
- [ ] Document deployment process

---

## 🎯 Success Criteria

### Phase 1 Success
- [x] Application runs in Docker container
- [x] docker-compose up works locally
- [x] All services connect properly
- [x] Development workflow unchanged

### Phase 2 Success
- [x] Image size < 150MB
- [x] Build time < 2 minutes
- [x] Layer caching optimized
- [x] Fast rebuilds

### Phase 3 Success
- [x] Zero critical vulnerabilities
- [x] Non-root execution
- [x] Security scan passes
- [x] Secrets externalized

### Phase 4 Success
- [x] Production deployment works
- [x] K8s manifests complete
- [x] CI/CD pipeline functional
- [x] Monitoring integrated

---

## 🔧 Technical Requirements

### Base Images
- **Build**: `node:22-alpine` (smallest, fastest)
- **Production**: `node:22-alpine`
- **MySQL**: `mysql:8.0`
- **Prometheus**: `prom/prometheus:latest`

### Resource Limits
```yaml
resources:
  requests:
    memory: "256Mi"
    cpu: "250m"
  limits:
    memory: "512Mi"
    cpu: "500m"
```

### Environment Variables
```bash
# Required
NODE_ENV=production
PORT=4000
DB_HOST=mysql
DB_PORT=3306
DB_USER=backend_user
DB_PASSWORD=<secret>
DB_NAME=backend_api
JWT_SECRET=<secret>

# Optional
LOG_LEVEL=info
RATE_LIMIT_MAX=100
CORS_ORIGIN=https://yourdomain.com
```

---

## 🚀 Quick Start Commands

### Development
```bash
# Build and start all services
docker-compose up -d

# View logs
docker-compose logs -f backend-api

# Run migrations
docker-compose exec backend-api npm run migrate:up

# Run tests
docker-compose exec backend-api npm test

# Stop all services
docker-compose down
```

### Production
```bash
# Build production image
docker build -t backend-api:latest .

# Run production container
docker run -d \
  --name backend-api \
  -p 4000:4000 \
  --env-file .env.production \
  backend-api:latest

# Check health
curl http://localhost:4000/health
```

### Kubernetes
```bash
# Apply manifests
kubectl apply -f k8s/

# Check deployment
kubectl get pods -l app=backend-api

# View logs
kubectl logs -f deployment/backend-api

# Scale deployment
kubectl scale deployment backend-api --replicas=5
```

---

## 📊 Metrics & Monitoring

### Container Metrics
- Image size: < 150MB
- Build time: < 2 minutes
- Startup time: < 10 seconds
- Memory usage: < 256MB (idle)
- CPU usage: < 10% (idle)

### Health Checks
- Liveness probe: `/health` every 30s
- Readiness probe: `/health` every 10s
- Startup probe: `/health` after 10s

---

## 🔗 Related Skills
- `.agents/skills/backend/9_devops/docker-containerization/SKILL.md`
- Docker best practices
- Multi-stage builds
- Security hardening
- K8s deployment

---

*Tags: #backend #devops #docker #containerization #kubernetes #deployment*  
*Priority: 🔴 CRITICAL*  
*Estimated Time: 4 weeks*  
*Last updated: 2026-04-22*
