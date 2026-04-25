# MySQL Advanced Plan - Phase 5: Monitoring and Maintenance Guide

## Overview

Phase 5 implements comprehensive monitoring, backup/recovery, and security hardening for the MySQL database.

## Table of Contents

1. [Performance Schema Monitoring](#performance-schema-monitoring)
2. [Backup and Disaster Recovery](#backup-and-disaster-recovery)
3. [Security Hardening](#security-hardening)
4. [API Endpoints](#api-endpoints)
5. [Automated Jobs](#automated-jobs)

---

## Performance Schema Monitoring

### Features

- **Slow Query Detection**: Identify queries taking longer than expected
- **Table I/O Monitoring**: Track read/write operations on tables
- **Index Usage Analysis**: Find unused or underutilized indexes
- **Performance Reports**: Comprehensive performance insights

### Service: `PerformanceMonitorService`

Located in: `src/services/performance-monitor.service.ts`

#### Methods

```typescript
// Get slow queries
const slowQueries = await performanceMonitorService.getSlowQueries(10);

// Get table I/O statistics
const tableIO = await performanceMonitorService.getTableIOStats(20);

// Get index usage
const indexUsage = await performanceMonitorService.getIndexUsage(20);

// Find unused indexes
const unusedIndexes = await performanceMonitorService.getUnusedIndexes();

// Get comprehensive report
const report = await performanceMonitorService.getPerformanceReport();

// Reset statistics
await performanceMonitorService.resetStatistics();
```

### API Endpoints

```bash
# Get slow queries
GET /monitoring/slow-queries?limit=10

# Get table I/O statistics
GET /monitoring/table-io?limit=20

# Get index usage
GET /monitoring/index-usage?limit=20

# Get unused indexes
GET /monitoring/unused-indexes

# Get comprehensive performance report
GET /monitoring/performance-report

# Reset performance schema statistics
POST /monitoring/reset-stats

# Check performance schema status
GET /monitoring/status
```

### Example Response

```json
{
  "success": true,
  "data": {
    "slowQueries": [
      {
        "digestText": "SELECT * FROM jobs WHERE ...",
        "countStar": 150,
        "avgSec": 2.5,
        "maxSec": 5.2,
        "sumRowsExamined": 50000,
        "sumRowsSent": 1000
      }
    ],
    "tableIO": [
      {
        "objectSchema": "job_board",
        "objectName": "jobs",
        "countRead": 10000,
        "countWrite": 500,
        "countFetch": 9500
      }
    ],
    "indexUsage": [
      {
        "tableName": "jobs",
        "indexName": "idx_jobs_status_published",
        "countRead": 5000,
        "countWrite": 0,
        "countFetch": 5000
      }
    ],
    "unusedIndexes": []
  }
}
```

---

## Backup and Disaster Recovery

### Features

- **Logical Backups**: Full database dumps using mysqldump
- **Schema-Only Backups**: Structure without data
- **Compressed Backups**: Gzip compression to save space
- **Backup Verification**: Integrity checks
- **Automated Cleanup**: Retention policy management
- **Restore Capability**: Easy restoration from backups

### Service: `BackupService`

Located in: `src/services/backup.service.ts`

#### Methods

```typescript
// Create full backup
const result = await backupService.createLogicalBackup({
  compress: true,
  includeData: true,
  tables: [], // Empty = all tables
});

// Create schema-only backup
const schemaBackup = await backupService.createSchemaBackup();

// List available backups
const backups = await backupService.listBackups();

// Verify backup integrity
const isValid = await backupService.verifyBackup('/path/to/backup.sql.gz');

// Restore from backup
const restoreResult = await backupService.restoreBackup('/path/to/backup.sql.gz');

// Cleanup old backups (30 days retention)
const deletedCount = await backupService.cleanupOldBackups(30);

// Get backup statistics
const stats = await backupService.getBackupStats();
```

### API Endpoints

```bash
# Create a new backup
POST /backup/create
Body: {
  "compress": true,
  "includeData": true,
  "tables": ["jobs", "users"] // Optional
}

# Create schema-only backup
POST /backup/create-schema

# List available backups
GET /backup/list

# Get backup statistics
GET /backup/stats

# Verify a backup
POST /backup/verify
Body: { "filePath": "/path/to/backup.sql.gz" }

# Restore from backup
POST /backup/restore
Body: { "filePath": "/path/to/backup.sql.gz" }

# Cleanup old backups
POST /backup/cleanup
Body: { "retentionDays": 30 }

# Trigger manual backup job
POST /backup/run-job
```

### Automated Backup Jobs

Located in: `src/jobs/backup.job.ts`

- **Daily Backup**: Runs at 2 AM every day
- **Weekly Cleanup**: Runs at 3 AM every Sunday
- **Retention**: 30 days by default

```typescript
// Start automated jobs
backupJob.start();

// Stop automated jobs
backupJob.stop();

// Run backup immediately
await backupJob.runNow();
```

### Backup Directory Structure

```
backups/
├── backup-2026-04-24T02-00-00-000Z.sql.gz
├── backup-2026-04-23T02-00-00-000Z.sql.gz
└── backup-2026-04-22T02-00-00-000Z.sql.gz
```

---

## Security Hardening

### Features

- **Security Audit**: Comprehensive security assessment
- **Anonymous User Removal**: Remove insecure anonymous accounts
- **Remote Root Disable**: Prevent remote root access
- **Password Validation**: Enforce strong password policies
- **User Management**: Monitor user accounts and privileges
- **SSL/TLS Support**: Encrypted connections

### Service: `SecurityAuditService`

Located in: `src/services/security-audit.service.ts`

#### Methods

```typescript
// Run comprehensive security audit
const report = await securityAuditService.runSecurityAudit();

// Remove anonymous users
await securityAuditService.removeAnonymousUsers();

// Disable remote root login
await securityAuditService.disableRemoteRootLogin();

// Install password validation plugin
await securityAuditService.installPasswordValidation();

// Configure password policy
await securityAuditService.configurePasswordPolicy({
  length: 8,
  mixedCase: true,
  numberCount: 1,
  specialCharCount: 1,
});

// Get current password policy
const policy = await securityAuditService.getPasswordPolicy();
```

### API Endpoints

```bash
# Run security audit
GET /security/audit

# Remove anonymous users
POST /security/remove-anonymous-users

# Disable remote root login
POST /security/disable-remote-root

# Install password validation plugin
POST /security/install-password-validation

# Configure password policy
POST /security/configure-password-policy
Body: {
  "length": 8,
  "mixedCase": true,
  "numberCount": 1,
  "specialCharCount": 1
}

# Get current password policy
GET /security/password-policy
```

### Security Audit Report

```json
{
  "success": true,
  "data": {
    "issues": [
      {
        "severity": "critical",
        "category": "Authentication",
        "description": "Found 1 anonymous user(s)",
        "recommendation": "DELETE FROM mysql.user WHERE user = ''"
      },
      {
        "severity": "high",
        "category": "Encryption",
        "description": "SSL/TLS is not enabled",
        "recommendation": "Enable SSL/TLS for encrypted connections"
      }
    ],
    "users": [
      {
        "user": "root",
        "host": "localhost",
        "hasPassword": true,
        "passwordExpired": false,
        "accountLocked": false
      }
    ],
    "sslEnabled": false,
    "auditLogEnabled": false,
    "summary": {
      "critical": 1,
      "high": 1,
      "medium": 2,
      "low": 0
    }
  }
}
```

### Manual Security Hardening

Run the SQL script: `scripts/security-hardening.sql`

```bash
mysql -u root -p < scripts/security-hardening.sql
```

This script will:
1. Remove anonymous users
2. Disable remote root login
3. Install password validation plugin (if available)
4. Configure password policy
5. Provide verification queries

---

## API Endpoints

### Monitoring Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/monitoring/slow-queries` | Get slow queries |
| GET | `/monitoring/table-io` | Get table I/O statistics |
| GET | `/monitoring/index-usage` | Get index usage |
| GET | `/monitoring/unused-indexes` | Get unused indexes |
| GET | `/monitoring/performance-report` | Get comprehensive report |
| POST | `/monitoring/reset-stats` | Reset statistics |
| GET | `/monitoring/status` | Check performance schema status |

### Backup Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/backup/create` | Create new backup |
| POST | `/backup/create-schema` | Create schema-only backup |
| GET | `/backup/list` | List available backups |
| GET | `/backup/stats` | Get backup statistics |
| POST | `/backup/verify` | Verify backup integrity |
| POST | `/backup/restore` | Restore from backup |
| POST | `/backup/cleanup` | Cleanup old backups |
| POST | `/backup/run-job` | Trigger manual backup |

### Security Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/security/audit` | Run security audit |
| POST | `/security/remove-anonymous-users` | Remove anonymous users |
| POST | `/security/disable-remote-root` | Disable remote root |
| POST | `/security/install-password-validation` | Install password plugin |
| POST | `/security/configure-password-policy` | Configure password policy |
| GET | `/security/password-policy` | Get password policy |

---

## Automated Jobs

### Backup Job

**Schedule:**
- Daily backup: 2 AM every day
- Weekly cleanup: 3 AM every Sunday

**Configuration:**
```typescript
// src/jobs/backup.job.ts
backupJob.start(); // Start automated jobs
backupJob.stop();  // Stop automated jobs
await backupJob.runNow(); // Manual trigger
```

---

## Configuration

### Environment Variables

```env
# Database Configuration
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=job_board

# Backup Configuration
BACKUP_DIR=./backups
BACKUP_RETENTION_DAYS=30
```

### MySQL Configuration

Add to `my.cnf` or `my.ini`:

```ini
[mysqld]
# Performance Schema
performance_schema = ON

# Slow Query Log
slow_query_log = ON
long_query_time = 1
log_queries_not_using_indexes = ON
slow_query_log_file = /var/log/mysql/slow-query.log

# SSL/TLS
ssl-ca=/path/to/ca.pem
ssl-cert=/path/to/server-cert.pem
ssl-key=/path/to/server-key.pem
require_secure_transport = ON

# Password Policy
validate_password.length = 8
validate_password.mixed_case_count = 1
validate_password.number_count = 1
validate_password.special_char_count = 1
validate_password.policy = MEDIUM

# Audit Log (if plugin installed)
audit_log_policy = ALL
audit_log_format = JSON
```

---

## Best Practices

### Monitoring

1. **Regular Reviews**: Check performance reports weekly
2. **Alert Setup**: Configure alerts for slow queries
3. **Index Optimization**: Remove unused indexes monthly
4. **Statistics Reset**: Reset performance schema quarterly

### Backup

1. **Test Restores**: Verify backups can be restored monthly
2. **Offsite Storage**: Store backups in multiple locations
3. **Encryption**: Encrypt backup files for sensitive data
4. **Documentation**: Document restore procedures

### Security

1. **Regular Audits**: Run security audits monthly
2. **Password Rotation**: Enforce password changes every 90 days
3. **Privilege Review**: Review user privileges quarterly
4. **SSL/TLS**: Always use encrypted connections in production
5. **Audit Logging**: Enable and monitor audit logs

---

## Troubleshooting

### Performance Schema Not Enabled

**Problem**: Performance schema queries fail

**Solution**:
```sql
-- Check status
SHOW VARIABLES LIKE 'performance_schema';

-- If OFF, add to my.cnf and restart MySQL
[mysqld]
performance_schema = ON
```

### Backup Fails

**Problem**: mysqldump command not found

**Solution**:
- Ensure MySQL client tools are installed
- Add MySQL bin directory to PATH
- Use full path to mysqldump

### Password Validation Plugin Not Available

**Problem**: Plugin installation fails

**Solution**:
- Check MySQL version (requires 5.7+)
- Verify plugin file exists in plugin directory
- Use alternative: `component_validate_password` (MySQL 8.0+)

---

## Metrics and Monitoring

### Key Metrics

- **Slow Query Rate**: < 1% of total queries
- **Average Query Time**: < 100ms
- **Index Hit Rate**: > 95%
- **Backup Success Rate**: 100%
- **Security Issues**: 0 critical, 0 high

### Grafana Dashboard

Import the dashboard from: `monitoring/grafana-dashboard.json`

Includes:
- Query performance metrics
- Table I/O statistics
- Index usage charts
- Backup status
- Security audit results

---

## Next Steps

1. **Enable Performance Schema** in MySQL configuration
2. **Configure Automated Backups** with appropriate retention
3. **Run Security Audit** and fix critical issues
4. **Set Up Monitoring Dashboard** in Grafana
5. **Test Disaster Recovery** procedures
6. **Document Runbooks** for common scenarios

---

*Last Updated: 2026-04-24*
*Phase 5 Status: Completed ✅*
