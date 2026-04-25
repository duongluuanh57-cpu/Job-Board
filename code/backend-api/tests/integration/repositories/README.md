# Repository Tests

Comprehensive test suite for database repository layer testing.

## Test Files

### 1. `base.repository.test.ts` (18 test cases)
Tests generic CRUD operations and cursor pagination from BaseRepository:

**CRUD Operations:**
- ✅ Create records with proper data handling
- ✅ Find by ID with soft-delete awareness
- ✅ Update existing records
- ✅ Soft delete (sets deleted_at timestamp)
- ✅ Hard delete (permanent removal)

**Cursor Pagination:**
- ✅ Default pagination with limit
- ✅ Max limit enforcement (100 items)
- ✅ Cursor-based navigation between pages
- ✅ Last page detection
- ✅ Cursor encoding/decoding

**Edge Cases:**
- ✅ Undefined values handled as NULL
- ✅ Soft-deleted records excluded from queries
- ✅ Invalid cursor handling

### 2. `job.repository.test.ts` (25 test cases)
Tests job-specific repository operations:

**Basic Operations:**
- ✅ Find job by slug
- ✅ Find job with company details (JOIN query)
- ✅ Soft-delete awareness

**Filtering & Search:**
- ✅ Filter by status (published, draft, closed)
- ✅ Filter by location (LIKE query)
- ✅ Filter by work_type (remote, onsite, hybrid)
- ✅ Filter by experience_level (junior, mid, senior)
- ✅ Filter by job_type (full-time, part-time, contract)
- ✅ Filter by badge (hot, new, urgent)
- ✅ Filter by company_id
- ✅ Search in title and description
- ✅ Combine multiple filters
- ✅ Pagination with filters

**Business Logic:**
- ✅ Increment views count
- ✅ Increment applications count
- ✅ Update job status with published_at handling
- ✅ Get published jobs (with deadline filtering)
- ✅ Get trending jobs (ordered by views/applications)
- ✅ Get jobs by badge type

### 3. `user.repository.test.ts` (20 test cases)
Tests user-specific repository operations:

**Basic Operations:**
- ✅ Find user by email
- ✅ Soft-delete awareness
- ✅ Create user with all fields
- ✅ Update user information
- ✅ Soft delete user

**Filtering:**
- ✅ Filter by status (active, inactive, suspended)
- ✅ Filter by email pattern (LIKE query)
- ✅ Password hash excluded from list results
- ✅ Pagination support

**User Management:**
- ✅ Verify email (set email_verified_at)
- ✅ Update user status

**Refresh Token Management:**
- ✅ Save hashed refresh token
- ✅ Validate correct refresh token
- ✅ Reject incorrect refresh token
- ✅ Reject expired refresh token
- ✅ Reject when no token stored
- ✅ Revoke refresh token (logout)
- ✅ Token validation fails after revocation
- ✅ Cleanup expired tokens (cron job)

### 4. `blocked-ip.repository.test.ts` (22 test cases)
Tests IP blocking repository operations:

**Block Status Checking:**
- ✅ Check if IP is blocked
- ✅ Return false for non-blocked IP
- ✅ Handle expired temporary blocks
- ✅ Handle active temporary blocks
- ✅ Handle permanent blocks

**IP Management:**
- ✅ Find blocked IP details
- ✅ Block new IP address
- ✅ Update existing blocked IP
- ✅ Block without reason
- ✅ Block with expiration date
- ✅ Unblock IP address
- ✅ Return false when unblocking non-existent IP
- ✅ Complete removal from database

**Listing & Cleanup:**
- ✅ List all active blocked IPs
- ✅ Exclude expired blocks from list
- ✅ Include block details in list
- ✅ Order by blocked_at DESC
- ✅ Cleanup expired temporary blocks
- ✅ Preserve permanent blocks during cleanup
- ✅ Preserve blocks without expiration
- ✅ Return count of cleaned records

**Edge Cases:**
- ✅ Handle IPv6 addresses
- ✅ Handle special characters in reason
- ✅ Handle very long reasons

## Running Tests

### Run all repository tests:
```bash
npm run test:integration -- tests/integration/repositories
```

### Run specific repository test:
```bash
npm run test:integration -- tests/integration/repositories/base.repository.test.ts
npm run test:integration -- tests/integration/repositories/job.repository.test.ts
npm run test:integration -- tests/integration/repositories/user.repository.test.ts
npm run test:integration -- tests/integration/repositories/blocked-ip.repository.test.ts
```

### Run with coverage:
```bash
npm run test:coverage:integration -- tests/integration/repositories
```

## Test Database Setup

Tests use the test database setup from `tests/helpers/test-db.ts`:

1. **Real Database Mode:** Uses MySQL `backend_api_test` database
2. **Mock Mode:** Falls back to mock database if MySQL unavailable
3. **Cleanup:** Automatic cleanup after each test suite

## Test Patterns

### 1. Database Transactions
Each test suite uses `beforeEach` to clean up test data:
```typescript
beforeEach(async () => {
  const pool = getTestPool();
  await pool.execute('DELETE FROM table WHERE condition');
});
```

### 2. Test Data Creation
Tests create their own data using repository methods:
```typescript
const createResult = await repository.create({
  field1: 'value1',
  field2: 'value2'
});
```

### 3. Assertions
Tests verify both return values and database state:
```typescript
expect(result.insertId).toBeGreaterThan(0);
const record = await repository.findById(result.insertId);
expect(record?.field1).toBe('value1');
```

### 4. Edge Case Testing
Tests cover error scenarios and edge cases:
```typescript
// Non-existent records
const notFound = await repository.findById(99999);
expect(notFound).toBeNull();

// Soft-deleted records
await repository.softDelete(id);
const deleted = await repository.findById(id);
expect(deleted).toBeNull();
```

## Coverage Goals

- **Total Test Cases:** 85 repository tests
- **Coverage Target:** 95%+ for repository layer
- **Test Types:**
  - CRUD operations: 100%
  - Query methods: 100%
  - Business logic: 100%
  - Edge cases: 100%

## Integration with CI/CD

These tests are part of the integration test suite and should run:
- Before merging pull requests
- Before deployment to staging/production
- As part of nightly test runs

## Dependencies

- **vitest:** Test framework
- **mysql2:** Database driver
- **bcrypt:** Password hashing (for user tests)
- **Test helpers:** `test-db.ts`, `test-app.ts`, `fixtures.ts`

## Notes

- Tests use real database queries for accurate testing
- Cursor pagination tested with 25+ records
- Refresh token tests verify bcrypt hashing
- IP blocking tests cover IPv4 and IPv6
- All tests clean up after themselves
