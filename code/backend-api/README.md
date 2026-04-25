# Backend API

<div align="center">

![Node.js](https://img.shields.io/badge/Node.js-22+-339933?style=flat&logo=node.js&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.0+-3178C6?style=flat&logo=typescript&logoColor=white)
![Fastify](https://img.shields.io/badge/Fastify-4.0+-000000?style=flat&logo=fastify&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-8.0+-4479A1?style=flat&logo=mysql&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-green?style=flat)

**Production-ready REST API** xây dựng bằng **Fastify 4**, **TypeScript**, **MySQL** với kiến trúc tách lớp, bảo mật cao, và tối ưu hiệu năng.

[Setup Guide](./docs/SETUP_GUIDE.md) • [API Docs](./docs/API.md) • [Architecture](./docs/ARCHITECTURE.md) • [Security](./docs/SECURITY.md)

</div>

---

## 📋 Mục lục

- [Tính năng nổi bật](#-tính-năng-nổi-bật)
- [Yêu cầu môi trường](#-yêu-cầu-môi-trường)
- [Cài đặt nhanh](#-cài-đặt-nhanh)
- [Cấu trúc dự án](#-cấu-trúc-dự-án)
- [API Endpoints](#-api-endpoints)
- [Bảo mật](#-bảo-mật)
- [Xử lý lỗi](#-xử-lý-lỗi)
- [Testing](#-testing)
- [Deployment](#-deployment)
- [Tài liệu](#-tài-liệu)

---

## ✨ Tính năng nổi bật

### 🏗️ Kiến trúc
- ✅ **Layered Architecture** - Route → Service → Repository
- ✅ **TypeScript** - Type-safe với strict mode
- ✅ **Dependency Injection** - Loose coupling, dễ test
- ✅ **Repository Pattern** - Tách biệt data access
- ✅ **Error Handling** - Centralized với custom error classes

### 🔒 Bảo mật
- ✅ **JWT Authentication** - Access + Refresh tokens (DB-backed)
- ✅ **Token Rotation** - Regenerate refresh token on use
- ✅ **Logout Endpoint** - Revoke refresh tokens
- ✅ **Role-Based Access Control** - User, Employer, Admin, Subadmin
- ✅ **Rate Limiting** - 100 req/min (configurable)
- ✅ **IP Blocking** - Auto-block sau 5 failed logins (DB-persistent)
- ✅ **Bcrypt Hashing** - Password security (cost 10)
- ✅ **SQL Injection Prevention** - Parameterized queries
- ✅ **CORS & Helmet** - Security headers

### 🚀 Hiệu năng
- ✅ **Connection Pooling** - MySQL pool với keep-alive
- ✅ **Cursor Pagination** - O(1) performance
- ✅ **Async/Await** - Non-blocking I/O
- ✅ **Graceful Shutdown** - Clean process termination
- ✅ **Auto Port Increment** - Tự tìm port khả dụng

### 📊 Database
- ✅ **MySQL 8.0+** - utf8mb4 support
- ✅ **Migration System** - Versioned SQL migrations
- ✅ **Automated Migrations** - npm run migrate:up/status
- ✅ **Soft Delete** - Audit trail preservation
- ✅ **Indexing Strategy** - Optimized queries
- ✅ **3NF Normalization** - Clean schema design
- ✅ **Cleanup Jobs** - Automated token/IP cleanup

### 📈 Monitoring & Observability
- ✅ **Prometheus Metrics** - HTTP, Database, Auth metrics
- ✅ **Custom Metrics** - Request duration, error rates, latency
- ✅ **Health Checks** - /health and /health/db endpoints
- ✅ **Kubernetes Ready** - ServiceMonitor & PrometheusRule
- ✅ **Alerting** - Pre-configured alerts for errors, latency, downtime
- ✅ **Grafana Compatible** - Ready-to-use dashboard queries

### 🛠️ Developer Experience
- ✅ **Hot Reload** - tsx watch mode
- ✅ **Type Safety** - Full TypeScript coverage
- ✅ **Linting** - ESLint + Prettier
- ✅ **Testing** - Vitest with coverage
- ✅ **Logging** - Pino structured logging
- ✅ **Environment Validation** - Zod schemas

---

## 🎯 Kiến trúc tổng quan

```
┌─────────────────────────────────────────────────────┐
│                   HTTP Request                       │
└─────────────────────┬───────────────────────────────┘
                      │
┌─────────────────────▼───────────────────────────────┐
│              ROUTES (Controller)                     │
│  • Input validation (Zod)                           │
│  • Authentication/Authorization                     │
│  • Response formatting                              │
└─────────────────────┬───────────────────────────────┘
                      │
┌─────────────────────▼───────────────────────────────┐
│              SERVICES (Business Logic)               │
│  • Business rules                                   │
│  • Transaction management                           │
│  • Error handling                                   │
└─────────────────────┬───────────────────────────────┘
                      │
┌─────────────────────▼───────────────────────────────┐
│           REPOSITORIES (Data Access)                 │
│  • Database queries                                 │
│  • CRUD operations                                  │
└─────────────────────┬───────────────────────────────┘
                      │
┌─────────────────────▼───────────────────────────────┐
│                   MySQL Database                     │
└─────────────────────────────────────────────────────┘
```

Chi tiết: [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md)

---

## 💻 Yêu cầu môi trường

| Thành phần | Phiên bản | Ghi chú |
|------------|-----------|---------|
| Node.js    | **>= 22.x** | LTS recommended |
| npm        | **>= 10.x** | Hoặc yarn/pnpm |
| MySQL      | **8.0+** | utf8mb4 support |
| TypeScript | **5.0+** | Dev dependency |

**Optional:**
- Docker & Docker Compose (cho containerized deployment)
- PM2 (cho process management)
- Redis (cho caching - future enhancement)

## 🚀 Cài đặt nhanh

### 1. Clone & Install

```bash
# Clone repository
git clone <repository-url>
cd backend-api

# Install dependencies
npm install
```

### 2. Cấu hình môi trường

```bash
# Copy environment template
cp .env.example .env

# Edit .env với editor của bạn
nano .env  # hoặc vim, code, etc.
```

**Các biến bắt buộc:**
- `JWT_SECRET` - Tối thiểu 32 ký tự (generate: `openssl rand -base64 32`)
- `JWT_REFRESH_SECRET` - Tối thiểu 32 ký tự
- `DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` - MySQL credentials

### 3. Tạo Database

```bash
# Login MySQL
mysql -u root -p

# Tạo database
CREATE DATABASE backend_api CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

# Tạo user (optional)
CREATE USER 'backend_user'@'localhost' IDENTIFIED BY 'your_password';
GRANT ALL PRIVILEGES ON backend_api.* TO 'backend_user'@'localhost';
FLUSH PRIVILEGES;
EXIT;
```

### 4. Chạy Migrations

```bash
# Tự động apply tất cả migrations (Khuyến nghị)
npm run migrate:up

# Kiểm tra migration status
npm run migrate:status

# Hoặc apply thủ công
mysql -u root -p backend_api < migrations/001_create_users_table.sql
mysql -u root -p backend_api < migrations/002_add_users_role_company.sql
mysql -u root -p backend_api < migrations/003_add_refresh_token_fields.sql
mysql -u root -p backend_api < migrations/004_create_blocked_ips_table.sql
```

Chi tiết migration: [`migrations/README.md`](./migrations/README.md)

### 5. Seed Admin Account

```bash
# Tạo tài khoản admin mặc định
npm run seed:admin

# Output sẽ hiển thị credentials
# ⚠️ ĐỔI MẬT KHẨU NGAY TRÊN PRODUCTION!
```

Hoặc chạy SQL thủ công: [`seeds/001_admin_user.sql`](./seeds/001_admin_user.sql)

### 6. Start Development Server

```bash
# Development mode (hot reload)
npm run dev

# Server sẽ chạy tại http://localhost:4000
# Health check: http://localhost:4000/health
```

### 🎉 Done!

API đã sẵn sàng tại `http://localhost:4000/api/v1`

**Test API:**
```bash
# Health check
curl http://localhost:4000/health

# Database check
curl http://localhost:4000/health/db
```

---

## 📜 Scripts

| Script | Command | Mô tả |
|--------|---------|--------|
| **Development** | `npm run dev` | Chạy dev server với hot reload (tsx watch) |
| **Build** | `npm run build` | Compile TypeScript → `dist/` |
| **Start** | `npm start` | Chạy production build (cần build trước) |
| **Test** | `npm test` | Chạy test suite với Vitest |
| **Test Watch** | `npm run test:watch` | Chạy tests ở watch mode |
| **Lint** | `npm run lint` | ESLint check |
| **Type Check** | `npm run type-check` | TypeScript type checking (`tsc --noEmit`) |
| **Seed Admin** | `npm run seed:admin` | Tạo tài khoản admin mặc định |
| **Migrate Up** | `npm run migrate:up` | Apply pending migrations |
| **Migrate Status** | `npm run migrate:status` | Check migration status |
| **Cleanup** | `npm run cleanup` | Cleanup expired tokens & IP blocks |

**Monitoring:**
- `/metrics` endpoint - Prometheus metrics (production: protect with auth)
- `/health` - Server health check
- `/health/db` - Database connection check

### Development Workflow

```bash
# 1. Start dev server
npm run dev

# 2. Make changes (auto-reload)

# 3. Run tests
npm test

# 4. Check types & lint
npm run type-check
npm run lint

# 5. Build for production
npm run build

# 6. Test production build
npm start
```

---

## 📁 Cấu trúc dự án

```
backend-api/
├── src/
│   ├── config/              # Configuration
│   │   ├── database.ts      # MySQL pool setup
│   │   └── env.ts           # Environment validation (Zod)
│   │
│   ├── middleware/          # Middleware
│   │   ├── auth.ts          # JWT authentication
│   │   └── ip-blocker.ts    # IP blocking logic (DB-backed)
│   │
│   ├── plugins/             # Fastify plugins
│   │   ├── error-handler.ts # Centralized error handling
│   │   └── security.ts      # CORS, Helmet, Rate limit
│   │
│   ├── routes/              # API routes (controllers)
│   │   ├── health.ts        # Health check endpoints
│   │   ├── users.ts         # User CRUD + auth
│   │   └── admin.ts         # Admin-only endpoints
│   │
│   ├── services/            # Business logic
│   │   └── user.service.ts  # User business logic
│   │
│   ├── repositories/        # Data access layer
│   │   ├── base.repository.ts       # Base CRUD operations
│   │   ├── user.repository.ts       # User-specific queries
│   │   └── blocked-ip.repository.ts # IP blocking queries
│   │
│   ├── types/               # TypeScript types
│   │   └── api.ts           # API request/response types
│   │
│   ├── utils/               # Utilities
│   │   ├── errors.ts        # Custom error classes
│   │   └── logger.ts        # Pino logger setup
│   │
│   ├── scripts/             # Utility scripts
│   │   ├── seed-admin.ts    # Admin seeding script
│   │   ├── migrate.ts       # Migration automation
│   │   └── cleanup-tokens.ts # Token/IP cleanup job
│   │
│   └── index.ts             # Application entry point
│
├── migrations/              # Database migrations
│   ├── 001_create_users_table.sql
│   ├── 002_add_users_role_company.sql
│   ├── 003_add_refresh_token_fields.sql
│   ├── 004_create_blocked_ips_table.sql
│   ├── MIGRATION_STATUS.md
│   └── README.md
│
├── seeds/                   # Database seeds
│   └── 001_admin_user.sql
│
├── tests/                   # Test files
│   └── role-conflict.test.md
│
├── k8s/                     # Kubernetes configs
│   ├── prometheus-servicemonitor.yaml  # Prometheus service discovery
│   ├── prometheus-rules.yaml           # Alerting & recording rules
│   └── README.md                        # K8s deployment guide
│
├── docs/                    # Documentation
│   ├── API.md               # API documentation
│   ├── DATA_MODEL.md        # Database schema
│   ├── IP_BLOCKING.md       # IP blocking guide
│   ├── RATE_LIMITING.md     # Rate limiting guide
│   ├── REFRESH_TOKEN.md     # Refresh token guide
│   ├── ARCHITECTURE.md      # Architecture documentation
│   ├── SECURITY.md          # Security documentation
│   ├── DATABASE.md          # Database documentation
│   └── DEPLOYMENT.md        # Deployment guide
├── README.md                # This file
│
├── .env.example             # Environment template
├── .gitignore
├── package.json
├── tsconfig.json
├── eslint.config.js
└── vitest.config.ts
```

### Kiến trúc Layers

**Route Layer** (`src/routes/`)
- HTTP request/response handling
- Input validation (Zod schemas)
- Authentication/authorization
- Response formatting

**Service Layer** (`src/services/`)
- Business logic
- Transaction management
- Error handling
- Framework-agnostic

**Repository Layer** (`src/repositories/`)
- Database queries only
- CRUD operations
- Query building
- No business logic

Chi tiết: [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md)

---

## 🔒 Bảo mật

### 1. JWT Authentication

**Dual-Token System with Database Storage:**
- **Access Token**: 7 days (configurable)
- **Refresh Token**: 30 days (configurable, stored in DB)
- **Token Rotation**: New refresh token generated on each refresh
- **Logout**: Revokes refresh token from database

```typescript
// Login response
{
  "data": {
    "user": { ... },
    "token": "eyJhbGciOiJIUzI1NiIs...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIs...",
    "expires_in": "7d"
  }
}

// Refresh response (with token rotation)
{
  "data": {
    "token": "new_access_token...",
    "refreshToken": "new_refresh_token...",  // ← New token
    "expires_in": "7d"
  }
}
```

**Features:**
- ✅ Refresh tokens hashed and stored in database
- ✅ Token rotation on refresh (old token invalidated)
- ✅ Logout revokes refresh token
- ✅ Automatic cleanup of expired tokens

**Configuration:**
```env
JWT_SECRET=your-secret-key-minimum-32-characters
JWT_EXPIRES_IN=7d
JWT_REFRESH_SECRET=your-refresh-secret-key-minimum-32-characters
JWT_REFRESH_EXPIRES_IN=30d
```

📖 Chi tiết trong [docs/SECURITY.md](./docs/SECURITY.md)

### 2. Role-Based Access Control (RBAC)

**Roles:**
- `user` - Regular user (public registration)
- `employer` - Employer account (public registration, requires company name)
- `admin` - Full system access (manual creation only)
- `subadmin` - Limited admin access (manual creation only)

**Role Conflict Detection:**
- Prevents same email with different roles
- Returns HTTP 409 with clear Vietnamese message

📖 [Role Conflict Tests](./tests/role-conflict.test.md)

### 3. Rate Limiting

**Default Configuration:**
```env
RATE_LIMIT_MAX=100              # requests per window
RATE_LIMIT_TIME_WINDOW=60000    # 60 seconds
```

**Response:**
```json
{
  "statusCode": 429,
  "message": "Bạn thao tác quá nhanh, vui lòng thử lại sau",
  "code": "RATE_LIMIT_EXCEEDED"
}
```

📖 Chi tiết trong [docs/SECURITY.md](./docs/SECURITY.md)

### 4. IP Blocking & Brute Force Protection

**Auto-Block:**
- 5 failed login attempts in 5 minutes → Block 15 minutes
- Blocks persisted to database (survives server restart)
- Automatic cleanup of expired blocks

**Manual Management:**
- Admin can block/unblock IPs
- Temporary or permanent blocks
- Block reason tracking
- Blocked by tracking (admin email)

**Database-Backed:**
```sql
-- blocked_ips table
CREATE TABLE blocked_ips (
  id INT AUTO_INCREMENT PRIMARY KEY,
  ip VARCHAR(45) NOT NULL,
  reason VARCHAR(255),
  blocked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  expires_at TIMESTAMP NULL,
  is_permanent BOOLEAN DEFAULT FALSE,
  blocked_by VARCHAR(100)
);
```

**Response:**
```json
{
  "statusCode": 403,
  "message": "Yêu cầu không hợp lệ. Vui lòng liên hệ quản trị viên.",
  "code": "IP_BLOCKED"
}
```

📖 Chi tiết trong [docs/SECURITY.md](./docs/SECURITY.md)

### 5. Password Security

- **Bcrypt hashing** with cost factor 10
- **Minimum 8 characters** requirement
- **Never stored in plain text**
- **Secure comparison** to prevent timing attacks

### 6. SQL Injection Prevention

**Parameterized Queries:**
```typescript
// ✅ SAFE
await pool.execute('SELECT * FROM users WHERE email = ?', [email]);

// ❌ DANGEROUS - Never do this!
await pool.execute(`SELECT * FROM users WHERE email = '${email}'`);
```

### 7. Security Headers

**Helmet Configuration:**
- Content Security Policy (CSP)
- Strict Transport Security (HSTS)
- X-Content-Type-Options
- X-Frame-Options
- X-XSS-Protection

### 8. CORS Configuration

```env
# Development
CORS_ORIGIN=*

# Production
CORS_ORIGIN=https://yourdomain.com
```

📖 **Full Security Documentation:** [docs/SECURITY.md](./docs/SECURITY.md)

---

## 🔌 API Endpoints

Base URL: `http://localhost:4000/api/v1`

### Health Check (No Auth)

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/health` | Server health status |
| `GET` | `/health/db` | Database connection check |

### Authentication (Public)

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/v1/users/register` | Register new user/employer |
| `POST` | `/api/v1/users/login` | Login with email/password |
| `POST` | `/api/v1/users/refresh` | Refresh access token (with rotation) |
| `POST` | `/api/v1/users/logout` | Logout and revoke refresh token |

### Users (Protected - JWT Required)

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `GET` | `/api/v1/users` | List users (paginated) | Bearer JWT |
| `GET` | `/api/v1/users/:id` | Get user by ID | Bearer JWT |
| `PATCH` | `/api/v1/users/:id` | Update user | Bearer JWT |
| `DELETE` | `/api/v1/users/:id` | Soft delete user | Bearer JWT |

### Admin (Protected - Admin Only)

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `GET` | `/api/v1/admin/blocked-ips` | List blocked IPs | Admin/Subadmin |
| `POST` | `/api/v1/admin/block-ip` | Block an IP | Admin/Subadmin |
| `POST` | `/api/v1/admin/unblock-ip` | Unblock an IP | Admin/Subadmin |

### Example Requests

**Register:**
```bash
curl -X POST http://localhost:4000/api/v1/users/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "password123",
    "name": "John Doe",
    "role": "user"
  }'
```

**Login:**
```bash
curl -X POST http://localhost:4000/api/v1/users/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "password123"
  }'
```

**Refresh Token (with rotation):**
```bash
curl -X POST http://localhost:4000/api/v1/users/refresh \
  -H "Content-Type: application/json" \
  -d '{"refreshToken":"your_refresh_token"}'

# Response includes NEW refresh token
{
  "data": {
    "token": "new_access_token...",
    "refreshToken": "new_refresh_token...",
    "expires_in": "7d"
  }
}
```

**Logout:**
```bash
curl -X POST http://localhost:4000/api/v1/users/logout \
  -H "Authorization: Bearer your_access_token"
```

**Get Users (with auth):**
```bash
curl -X GET http://localhost:4000/api/v1/users \
  -H "Authorization: Bearer <your_jwt_token>"
```

**Full API Documentation:** [docs/API.md](./docs/API.md)

### Monitoring Endpoints

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `GET` | `/metrics` | Prometheus metrics | None (protect in prod) |
| `GET` | `/health` | Server health | None |
| `GET` | `/health/db` | Database health | None |

**Metrics Example:**
```bash
# View all metrics
curl http://localhost:4000/metrics

# Sample output:
# http_requests_total{method="GET",route="/api/v1/users",status_code="200"} 150
# http_request_duration_seconds_bucket{method="GET",route="/api/v1/users",le="0.1"} 145
# database_query_duration_seconds_bucket{operation="SELECT",table="users",le="0.01"} 200
# authentication_attempts_total{status="success",type="login"} 50
```

📖 **Full Monitoring Guide:** [docs/Backend/Monitoring and Metrics.md](../../docs/Backend/Monitoring%20and%20Metrics.md)

---

## ⚠️ Xử lý lỗi

Backend có hệ thống xử lý lỗi toàn diện với **messages tiếng Việt** thân thiện người dùng.

### HTTP Status Codes

| Status | Error Type | Ví dụ Message |
|--------|------------|---------------|
| 400 | Bad Request | "Dữ liệu không hợp lệ" |
| 401 | Unauthorized | "Email hoặc mật khẩu không đúng" |
| 403 | Forbidden | "Yêu cầu không hợp lệ" (IP blocked) |
| 404 | Not Found | "Không tìm thấy người dùng" |
| 409 | Conflict | "Email đã được đăng ký" |
| 422 | Validation Error | "Email không hợp lệ" |
| 429 | Too Many Requests | "Bạn thao tác quá nhanh, vui lòng thử lại sau" |
| 500 | Internal Server Error | "Đã có lỗi xảy ra" |
| 503 | Service Unavailable | "Không thể kết nối database" |

### Error Response Format

```json
{
  "statusCode": 409,
  "error": "Conflict",
  "message": "Email đã được đăng ký",
  "code": "CONFLICT"
}
```

### Validation Error (422)

```json
{
  "statusCode": 422,
  "error": "Unprocessable Entity",
  "message": "Validation failed",
  "code": "VALIDATION_ERROR",
  "details": [
    {
      "field": "email",
      "message": "Email không hợp lệ",
      "code": "invalid_string"
    },
    {
      "field": "password",
      "message": "Mật khẩu phải có ít nhất 8 ký tự",
      "code": "too_small"
    }
  ]
}
```

### Common Error Scenarios

**1. Email Already Exists (Same Role)**
```json
{
  "statusCode": 409,
  "message": "Email đã được đăng ký"
}
```

**2. Email Exists (Different Role)**
```json
{
  "statusCode": 409,
  "message": "Email này đã tồn tại với loại tài khoản người dùng. Vui lòng sử dụng email khác hoặc đăng nhập."
}
```

**3. Rate Limit Exceeded**
```json
{
  "statusCode": 429,
  "message": "Bạn thao tác quá nhanh, vui lòng thử lại sau",
  "code": "RATE_LIMIT_EXCEEDED"
}
```

**4. IP Blocked**
```json
{
  "statusCode": 403,
  "message": "Yêu cầu không hợp lệ. Vui lòng thử lại sau.",
  "code": "IP_BLOCKED"
}
```

**5. Invalid JWT Token**
```json
{
  "statusCode": 401,
  "message": "Token không hợp lệ hoặc đã hết hạn",
  "code": "UNAUTHORIZED"
}
```

### Custom Error Classes

```typescript
// Base error
class AppError extends Error {
  constructor(
    public statusCode: number,
    public message: string,
    public code?: string
  ) { ... }
}

// Specific errors
class ValidationError extends AppError { ... }
class UnauthorizedError extends AppError { ... }
class NotFoundError extends AppError { ... }
class ConflictError extends AppError { ... }
```

---

## Biến môi trường

Xem đầy đủ mẫu trong [`.env.example`](./.env.example). Các biến được validate bởi `src/config/env.ts` khi process khởi động.

### Biến quan trọng

```env
# Database
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=backend_api

# JWT
JWT_SECRET=your-secret-key-minimum-32-characters
JWT_EXPIRES_IN=7d
JWT_REFRESH_SECRET=your-refresh-secret-key-minimum-32-characters
JWT_REFRESH_EXPIRES_IN=30d

# Security
RATE_LIMIT_MAX=100
RATE_LIMIT_TIME_WINDOW=60000
CORS_ORIGIN=http://localhost:3000

# Server
PORT=4000
HOST=0.0.0.0
NODE_ENV=development
```

## 🧪 Testing

### Test Stack

- **Framework**: Vitest
- **Coverage**: c8
- **Assertions**: Chai (via Vitest)
- **Mocking**: Vitest mocks

### Running Tests

```bash
# Run all tests
npm test

# Watch mode
npm run test:watch

# Coverage report
npm run test:coverage

# Specific test file
npm test -- user.service.test.ts
```

### Test Structure

```
tests/
├── unit/
│   ├── services/
│   │   └── user.service.test.ts
│   └── repositories/
│       └── user.repository.test.ts
├── integration/
│   ├── auth.test.ts
│   └── users.test.ts
└── e2e/
    └── api.test.ts
```

### Test Categories

**1. Unit Tests** - Services & Repositories
```typescript
describe('UserService', () => {
  it('should register new user', async () => {
    const mockRepo = new MockUserRepository();
    const service = new UserService(mockRepo);
    
    const user = await service.register({
      email: 'test@example.com',
      password: 'password123',
      name: 'Test User',
      role: 'user'
    });
    
    expect(user.email).toBe('test@example.com');
  });
});
```

**2. Integration Tests** - API Endpoints
```typescript
describe('POST /api/v1/users/register', () => {
  it('should create user and return 201', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/users/register',
      payload: {
        email: 'test@example.com',
        password: 'password123',
        name: 'Test User',
        role: 'user'
      }
    });
    
    expect(response.statusCode).toBe(201);
    expect(response.json().data.email).toBe('test@example.com');
  });
});
```

**3. Security Tests**
- Rate limiting
- IP blocking
- Role conflict detection
- JWT validation

📖 [Role Conflict Test Cases](./tests/role-conflict.test.md)

### Code Quality

```bash
# Type checking
npm run type-check

# Linting
npm run lint

# Fix lint issues
npm run lint -- --fix
```

---

## 🚢 Deployment

### Quick Deploy Options

**1. Traditional Server (PM2)**
```bash
npm run build
pm2 start ecosystem.config.js
```

**2. Docker**
```bash
docker build -t backend-api .
docker run -p 4000:4000 --env-file .env backend-api
```

**3. Docker Compose**
```bash
docker-compose up -d
```

**4. Cloud Platforms**
- AWS (Elastic Beanstalk, ECS, Lambda)
- Google Cloud (Cloud Run, App Engine)
- Azure (App Service)
- Heroku

### Production Checklist

- [ ] Environment variables configured
- [ ] Database migrations applied (npm run migrate:up)
- [ ] JWT secrets changed (32+ characters)
- [ ] CORS origin set correctly
- [ ] Rate limiting configured
- [ ] HTTPS enabled
- [ ] Database backups scheduled
- [ ] Monitoring/logging configured
- [ ] Error tracking (Sentry, etc.)
- [ ] Health check endpoints working
- [ ] Load testing completed
- [ ] Security audit passed
- [ ] Cleanup cron job scheduled (npm run cleanup)
- [ ] IP blocking database initialized

### Deployment Strategies

**Blue-Green Deployment:**
```bash
# Deploy to green environment
pm2 start ecosystem.config.js --name backend-api-green

# Test green environment
curl http://localhost:4001/health

# Switch traffic
pm2 stop backend-api-blue
pm2 restart backend-api-green --name backend-api
```

**Rolling Deployment:**
```bash
# Update instances one by one
pm2 reload backend-api
```

**Canary Deployment:**
```bash
# Deploy to 10% of instances
# Monitor metrics
# Gradually increase to 100%
```

📖 **Full Deployment Guide:** [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md)

---

## 📚 Tài liệu

## 📚 Tài liệu

**📖 [Complete Documentation Index](./docs/INDEX.md)** - Browse all documentation

### Core Documentation

| Document | Description |
|----------|-------------|
| [docs/SETUP_GUIDE.md](./docs/SETUP_GUIDE.md) | **Hướng dẫn setup chi tiết từ A-Z** |
| [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) | Kiến trúc hệ thống, design patterns, authorization & user roles |
| [docs/SECURITY.md](./docs/SECURITY.md) | **Bảo mật: JWT, RBAC, Rate Limiting, IP Blocking, Refresh Tokens** |
| [docs/DATABASE.md](./docs/DATABASE.md) | **Schema design, migrations, data model** |
| [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md) | Hướng dẫn triển khai: Docker, Cloud, CI/CD |
| [docs/CHANGELOG.md](./docs/CHANGELOG.md) | Version history và migration guides |

### API Documentation

| Document | Description |
|----------|-------------|
| [docs/API.md](./docs/API.md) | **API endpoints + practical examples** |

### Migration & Testing

| Document | Description |
|----------|-------------|
| [migrations/README.md](./migrations/README.md) | Database migration strategy |
| [migrations/MIGRATION_STATUS.md](./migrations/MIGRATION_STATUS.md) | Migration status và details |
| [tests/role-conflict.test.md](./tests/role-conflict.test.md) | Role conflict test cases |

---

## 🆕 What's New (Latest Updates)

### ✅ Recently Implemented

1. **Refresh Token Storage** - Tokens now stored in database with hashing
2. **Token Rotation** - New refresh token generated on each refresh
3. **Logout Endpoint** - POST /api/v1/users/logout to revoke tokens
4. **IP Blocking Persistence** - Blocked IPs stored in database (survives restart)
5. **Automated Migrations** - `npm run migrate:up` and `npm run migrate:status`
6. **Cleanup Jobs** - `npm run cleanup` for expired tokens and IP blocks
7. **Migration 003** - Added refresh_token fields and fixed role ENUM
8. **Migration 004** - Created blocked_ips table

### 📊 Implementation Status

**Overall: 95% Complete** for production-ready MVP

- ✅ Core Features: 100%
- ✅ Security: 90%
- ✅ Infrastructure: 100%
- ⚠️ Optional: Email verification endpoints

Chi tiết implementation trong [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) và [docs/SECURITY.md](./docs/SECURITY.md).

---

## 🔧 Troubleshooting

## 🔧 Troubleshooting

### Common Issues

**1. Port Already in Use**
```bash
# Find process using port
lsof -i :4000  # Linux/Mac
netstat -ano | findstr :4000  # Windows

# Kill process
kill -9 <PID>  # Linux/Mac
taskkill /PID <PID> /F  # Windows

# Or let app auto-increment port (built-in feature)
```

**2. Database Connection Failed**
```bash
# Check MySQL is running
sudo systemctl status mysql  # Linux
brew services list  # Mac
net start MySQL80  # Windows

# Test connection
mysql -h localhost -u root -p

# Check credentials in .env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=backend_api
```

**3. Migration Errors**
```bash
# Check current database state
mysql -u root -p backend_api -e "SHOW TABLES;"

# Re-run migrations in order
mysql -u root -p backend_api < migrations/001_create_users_table.sql
mysql -u root -p backend_api < migrations/002_add_users_role_company.sql

# Check for errors
mysql -u root -p backend_api -e "DESCRIBE users;"
```

**4. JWT Token Invalid**
```bash
# Verify JWT_SECRET is set and >= 32 characters
echo $JWT_SECRET | wc -c

# Regenerate secret
openssl rand -base64 32

# Update .env and restart server
```

**5. Rate Limit Too Strict (Development)**
```env
# Increase limits in .env
RATE_LIMIT_MAX=1000
RATE_LIMIT_TIME_WINDOW=60000

# Or disable temporarily
# Comment out rate limit plugin in src/plugins/security.ts
```

**6. IP Blocked Accidentally**
```bash
# Unblock via admin API
curl -X POST http://localhost:4000/api/v1/admin/unblock-ip \
  -H "Authorization: Bearer <admin_token>" \
  -H "Content-Type: application/json" \
  -d '{"ip": "127.0.0.1"}'

# Or clear in-memory blocks (restart server)
pm2 restart backend-api
```

**7. TypeScript Errors**
```bash
# Clean build
rm -rf dist/
npm run build

# Check for type errors
npm run type-check

# Update dependencies
npm update
```

**8. Out of Memory**
```bash
# Increase Node.js memory limit
NODE_OPTIONS="--max-old-space-size=2048" npm start

# Or in PM2 ecosystem.config.js
max_memory_restart: '1G'
```

### Getting Help

**Check Logs:**
```bash
# Development
npm run dev  # Logs to console

# Production (PM2)
pm2 logs backend-api

# Docker
docker logs backend-api
```

**Enable Debug Mode:**
```env
LOG_LEVEL=debug
NODE_ENV=development
```

**Report Issues:**
- Check existing issues on GitHub
- Provide error logs and environment details
- Include steps to reproduce

---

## 🤝 Contributing

We welcome contributions! Please follow these guidelines:

### Development Setup

```bash
# Fork and clone
git clone <your-fork-url>
cd backend-api

# Install dependencies
npm install

# Create feature branch
git checkout -b feature/your-feature-name

# Make changes and test
npm test
npm run type-check
npm run lint

# Commit with conventional commits
git commit -m "feat: add new feature"

# Push and create PR
git push origin feature/your-feature-name
```

### Commit Convention

```
feat: new feature
fix: bug fix
docs: documentation changes
style: code style changes (formatting)
refactor: code refactoring
test: add or update tests
chore: maintenance tasks
```

### Code Style

- Follow existing code style
- Use TypeScript strict mode
- Add JSDoc comments for public APIs
- Write tests for new features
- Update documentation

---

## 📄 License

MIT License - see [LICENSE](./LICENSE) file for details

---

## 👥 Authors

**Backend Team**
- Architecture & Design
- Security Implementation
- API Development

---

## 🙏 Acknowledgments

- [Fastify](https://www.fastify.io/) - Fast and low overhead web framework
- [TypeScript](https://www.typescriptlang.org/) - Type-safe JavaScript
- [MySQL](https://www.mysql.com/) - Reliable database
- [Vitest](https://vitest.dev/) - Fast unit testing
- [Zod](https://zod.dev/) - Schema validation

---

<div align="center">

**⭐ Star this repo if you find it helpful!**

Made with ❤️ by Backend Team

</div>
