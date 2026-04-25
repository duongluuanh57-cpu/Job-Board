# Backend Setup Guide

#backend #setup #development #environment

> **Purpose:** Complete setup guide for local development environment, from zero to running backend API.

## Related Documents
- [[Backend Architecture]] - System architecture overview
- [[API Reference]] - API endpoints documentation
- [[Database Schema]] - Database structure
- [[Testing Guide]] - Testing strategy and results

---

## 📋 Prerequisites

### Required Software

| Software | Version | Purpose |
|----------|---------|---------|
| **Node.js** | 22+ | Runtime environment |
| **npm** | 10+ | Package manager |
| **MySQL** | 8.0+ | Database |
| **Git** | Latest | Version control |

### Optional Software

| Software | Purpose |
|----------|---------|
| **MySQL Workbench** | Database GUI |
| **Postman** | API testing |
| **VS Code** | Code editor |

---

## 🚀 Quick Start (5 minutes)

```bash
# 1. Clone repository
git clone <repository-url>
cd code/backend-api

# 2. Install dependencies
npm install

# 3. Setup environment
cp .env.example .env
# Edit .env with your database credentials

# 4. Setup database
npm run migrate:up

# 5. Seed data (optional)
npm run seed:jobs

# 6. Start development server
npm run dev

# 7. Test API
curl http://localhost:4000/health
```

**Expected output:**
```json
{
  "status": "ok",
  "timestamp": "2026-04-20T08:00:00.000Z"
}
```

---

## 📦 Detailed Setup

### Step 1: Install Node.js

**macOS (Homebrew):**
```bash
brew install node@22
```

**Ubuntu/Debian:**
```bash
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt-get install -y nodejs
```

**Windows:**
- Download from [nodejs.org](https://nodejs.org/)
- Install LTS version (22+)

**Verify installation:**
```bash
node --version  # Should show v22.x.x
npm --version   # Should show 10.x.x
```

### Step 2: Install MySQL

**macOS (Homebrew):**
```bash
brew install mysql@8.0
brew services start mysql@8.0
```

**Ubuntu/Debian:**
```bash
sudo apt update
sudo apt install mysql-server
sudo systemctl start mysql
sudo mysql_secure_installation
```

**Windows:**
- Download from [mysql.com](https://dev.mysql.com/downloads/mysql/)
- Install MySQL 8.0+
- Remember root password

**Verify installation:**
```bash
mysql --version  # Should show 8.0.x
```

### Step 3: Create Database

**Login to MySQL:**
```bash
mysql -u root -p
```

**Create database and user:**
```sql
-- Create database
CREATE DATABASE backend_api CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Create user (replace 'password' with strong password)
CREATE USER 'backend_user'@'localhost' IDENTIFIED BY 'your_secure_password';

-- Grant privileges
GRANT ALL PRIVILEGES ON backend_api.* TO 'backend_user'@'localhost';
FLUSH PRIVILEGES;

-- Verify
SHOW DATABASES;
SELECT user, host FROM mysql.user WHERE user = 'backend_user';

-- Exit
EXIT;
```

**Test connection:**
```bash
mysql -u backend_user -p backend_api
# Enter password when prompted
# Should connect successfully
```

### Step 4: Clone Repository

```bash
# Clone repository
git clone <repository-url>
cd code/backend-api

# Check structure
ls -la
# Should see: src/, tests/, migrations/, package.json, etc.
```

### Step 5: Install Dependencies

```bash
# Install all dependencies
npm install

# Verify installation
npm list --depth=0
```

**Key dependencies installed:**
- `fastify` - Web framework
- `mysql2` - MySQL driver
- `zod` - Schema validation
- `jsonwebtoken` - JWT authentication
- `bcrypt` - Password hashing
- `pino` - Logging
- `prom-client` - Prometheus metrics
- `vitest` - Testing framework

### Step 6: Environment Configuration

**Copy example environment file:**
```bash
cp .env.example .env
```

**Edit `.env` file:**
```bash
# Server Configuration
PORT=4000
NODE_ENV=development

# Database Configuration
DB_HOST=localhost
DB_PORT=3306
DB_USER=backend_user
DB_PASSWORD=your_secure_password
DB_NAME=backend_api
DB_CONNECTION_LIMIT=10

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRES_IN=7d
REFRESH_TOKEN_EXPIRES_IN=30d

# CORS Configuration
CORS_ORIGIN=http://localhost:3000,http://localhost:3001

# Rate Limiting
RATE_LIMIT_MAX=100
RATE_LIMIT_TIME_WINDOW=15m
```

**⚠️ Important:**
- Change `JWT_SECRET` to a strong random string
- Use strong `DB_PASSWORD`
- Never commit `.env` to git

**Generate secure JWT secret:**
```bash
# macOS/Linux
openssl rand -base64 32

# Node.js
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

### Step 7: Database Migrations

**Run migrations:**
```bash
# Apply all migrations
npm run migrate:up

# Check migration status
npm run migrate:status
```

**Expected output:**
```
✓ Migration 001_create_users_table.sql applied
✓ Migration 002_add_users_role_company.sql applied
✓ Migration 003_add_refresh_token_fields.sql applied
✓ Migration 004_create_blocked_ips_table.sql applied
✓ Migration 005_create_companies_table.sql applied
✓ Migration 006_create_categories_table.sql applied
✓ Migration 007_create_skills_table.sql applied
✓ Migration 008_create_jobs_table.sql applied
✓ Migration 009_create_job_skills_table.sql applied
✓ Migration 010_create_job_categories_table.sql applied
✓ Migration 011_create_applications_table.sql applied
✓ Migration 012_create_saved_jobs_table.sql applied

All migrations applied successfully!
```

**Verify tables:**
```bash
mysql -u backend_user -p backend_api -e "SHOW TABLES;"
```

**Expected tables:**
```
+------------------------+
| Tables_in_backend_api  |
+------------------------+
| applications           |
| blocked_ips            |
| categories             |
| companies              |
| job_categories         |
| job_skills             |
| jobs                   |
| saved_jobs             |
| schema_versions        |
| skills                 |
| users                  |
+------------------------+
```

### Step 8: Seed Data (Optional)

**Seed jobs and companies:**
```bash
npm run seed:jobs
```

**Expected output:**
```
✓ Created 6 companies
✓ Created 18 jobs
Seed completed successfully!
```

**Verify data:**
```bash
mysql -u backend_user -p backend_api -e "SELECT COUNT(*) FROM companies;"
# Should show: 6

mysql -u backend_user -p backend_api -e "SELECT COUNT(*) FROM jobs;"
# Should show: 18
```

### Step 9: Start Development Server

```bash
# Start with hot reload
npm run dev
```

**Expected output:**
```
[INFO] Server listening on http://localhost:4000
[INFO] Environment: development
[INFO] Database connected: backend_api
[INFO] Routes registered: 22 endpoints
```

**Server should be running on:** `http://localhost:4000`

---

## ✅ Verify Installation

### 1. Health Check

```bash
curl http://localhost:4000/health
```

**Expected:**
```json
{
  "status": "ok",
  "timestamp": "2026-04-20T08:00:00.000Z"
}
```

### 2. Database Health Check

```bash
curl http://localhost:4000/health/db
```

**Expected:**
```json
{
  "status": "ok",
  "database": "connected",
  "timestamp": "2026-04-20T08:00:00.000Z"
}
```

### 3. Metrics Endpoint

```bash
curl http://localhost:4000/metrics
```

**Expected:** Prometheus metrics output (text format)

### 4. Test API Endpoint

```bash
# Get published jobs
curl http://localhost:4000/api/v1/jobs/published
```

**Expected:**
```json
{
  "data": [
    {
      "id": 1,
      "title": "Senior Frontend Developer",
      "company": {
        "name": "TechViet Solutions",
        "logo_url": "..."
      },
      "location": "Hà Nội",
      ...
    }
  ]
}
```

### 5. Run Tests

```bash
# Run all tests
npm test

# Run unit tests only
npm run test:unit

# Run integration tests only
npm run test:integration

# Run with coverage
npm run test:coverage
```

**Expected:** Tests should pass (note: some integration tests may be skipped if MySQL not available)

---

## 🔧 Development Workflow

### Daily Development

```bash
# 1. Start development server
npm run dev

# 2. Make changes to code
# Files in src/ will auto-reload

# 3. Test changes
curl http://localhost:4000/api/v1/...

# 4. Run tests
npm test

# 5. Check types
npm run type-check

# 6. Lint code
npm run lint
```

### Available Scripts

```bash
# Development
npm run dev              # Start with hot reload
npm run build            # Build for production
npm start                # Start production server

# Database
npm run migrate:up       # Apply migrations
npm run migrate:status   # Check migration status
npm run seed:jobs        # Seed jobs data

# 3. **Run Tests Frequently:**
   - `npm run test:all` - Full test suite
   - `npm run type-check` - **MANDATORY**: Ensure no TS errors
   - `npm run lint` - **MANDATORY**: Maintain code style
   - `npm run test:coverage` - Check coverage
 report
npm run test:watch       # Watch mode

# Code Quality
npm run type-check       # TypeScript type checking
npm run lint             # ESLint
npm run format           # Prettier formatting
```

---

## 🐛 Troubleshooting

### Issue: Cannot connect to MySQL

**Error:**
```
Error: connect ECONNREFUSED 127.0.0.1:3306
```

**Solutions:**
```bash
# Check if MySQL is running
# macOS
brew services list | grep mysql

# Ubuntu/Linux
sudo systemctl status mysql

# Start MySQL if not running
# macOS
brew services start mysql@8.0

# Ubuntu/Linux
sudo systemctl start mysql

# Verify connection
mysql -u backend_user -p backend_api
```

### Issue: Migration fails

**Error:**
```
Error: Table 'users' already exists
```

**Solutions:**
```bash
# Check migration status
npm run migrate:status

# If needed, drop database and recreate
mysql -u root -p -e "DROP DATABASE backend_api;"
mysql -u root -p -e "CREATE DATABASE backend_api CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"

# Re-run migrations
npm run migrate:up
```

### Issue: Port 4000 already in use

**Error:**
```
Error: listen EADDRINUSE: address already in use :::4000
```

**Solutions:**
```bash
# Find process using port 4000
# macOS/Linux
lsof -i :4000

# Kill process
kill -9 <PID>

# Or change port in .env
PORT=4001
```

### Issue: JWT_SECRET not set

**Error:**
```
Error: JWT_SECRET is required
```

**Solution:**
```bash
# Generate secure secret
openssl rand -base64 32

# Add to .env
JWT_SECRET=<generated-secret>
```

### Issue: Tests failing

**Error:**
```
71 tests skipped - Plugin registration errors
```

**Note:** This is a known issue. Tests are skipped when MySQL is not available. The test infrastructure uses a mock database fallback.

**Solutions:**
```bash
# Ensure MySQL is running
brew services start mysql@8.0

# Verify database connection
mysql -u backend_user -p backend_api

# Run tests again
npm test
```

---

## 🔐 Security Setup

### 1. Generate Strong Secrets

```bash
# JWT Secret
openssl rand -base64 32

# Database Password
openssl rand -base64 24
```

### 2. Secure Environment Variables

```bash
# Never commit .env to git
echo ".env" >> .gitignore

# Use different secrets for each environment
# - Development: .env
# - Staging: .env.staging
# - Production: .env.production
```

### 3. Database User Permissions

```sql
-- Create separate users for different environments
CREATE USER 'backend_dev'@'localhost' IDENTIFIED BY 'dev_password';
CREATE USER 'backend_prod'@'localhost' IDENTIFIED BY 'strong_prod_password';

-- Grant minimal required permissions
GRANT SELECT, INSERT, UPDATE, DELETE ON backend_api.* TO 'backend_prod'@'localhost';
```

---

## 📊 Monitoring Setup

### Prometheus (Optional)

**Install Prometheus:**
```bash
# macOS
brew install prometheus

# Ubuntu
sudo apt install prometheus
```

**Configure Prometheus:**
```yaml
# prometheus.yml
scrape_configs:
  - job_name: 'backend-api'
    static_configs:
      - targets: ['localhost:4000']
    metrics_path: '/metrics'
    scrape_interval: 30s
```

**Start Prometheus:**
```bash
prometheus --config.file=prometheus.yml
```

**Access:** `http://localhost:9090`

### Grafana (Optional)

**Install Grafana:**
```bash
# macOS
brew install grafana

# Ubuntu
sudo apt install grafana
```

**Start Grafana:**
```bash
# macOS
brew services start grafana

# Ubuntu
sudo systemctl start grafana-server
```

**Access:** `http://localhost:3000` (default: admin/admin)

---

## 🚀 Production Setup

### Environment Variables

```bash
# Production .env
NODE_ENV=production
PORT=4000

# Use strong secrets
JWT_SECRET=<strong-random-secret>
DB_PASSWORD=<strong-database-password>

# Production database
DB_HOST=production-db-host
DB_NAME=backend_api_prod

# Restrict CORS
CORS_ORIGIN=https://yourdomain.com

# Stricter rate limiting
RATE_LIMIT_MAX=50
RATE_LIMIT_TIME_WINDOW=15m
```

### Build for Production

```bash
# Build TypeScript
npm run build

# Test production build
NODE_ENV=production npm start

# Verify
curl http://localhost:4000/health
```

### Process Manager (PM2)

```bash
# Install PM2
npm install -g pm2

# Start with PM2
pm2 start dist/index.js --name backend-api

# Enable startup script
pm2 startup
pm2 save

# Monitor
pm2 monit

# Logs
pm2 logs backend-api
```

---

## 📚 Next Steps

After setup is complete:

1. **Read Documentation:**
   - [[Backend Architecture]] - Understand system design
   - [[API Reference]] - Learn API endpoints
   - [[Security Guide]] - Security best practices

2. **Explore Code:**
   - `src/routes/` - API endpoints
   - `src/services/` - Business logic
   - `src/repositories/` - Database queries

3. **Run Tests:**
   - `npm test` - Verify everything works
   - `npm run test:coverage` - Check coverage

4. **Start Development:**
   - [[Testing Guide]] - Testing strategy and results
   - Create your first feature
   - Write tests

---

## 🔗 Related Documentation

- [[Backend Architecture]] - System architecture
- [[API Reference]] - API documentation
- [[Database Schema]] - Database structure
- [[Security Guide]] - Security implementation
- [[Testing Guide]] - Testing strategy and results

---

## 🆘 Getting Help

**Common Issues:**
- Check [Troubleshooting](#troubleshooting) section above
- Review error logs: `npm run dev` output
- Check database connection: `mysql -u backend_user -p backend_api`

**Resources:**
- [Fastify Documentation](https://www.fastify.io/docs/)
- [MySQL Documentation](https://dev.mysql.com/doc/)
- [Node.js Documentation](https://nodejs.org/docs/)

---

*Tags: #backend #setup #development #environment #mysql #nodejs*  
*Last updated: 2026-04-20*
