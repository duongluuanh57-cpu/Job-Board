# 🧪 Testing Workflow Guide - Complete

#testing #workflow #backend #frontend #vitest #playwright

> **Mục tiêu:** Quy trình chuẩn cho Unit, Integration, E2E testing trên cả Backend (Fastify) và Frontend (Next.js). Đảm bảo 100% test pass rate và coverage > 80%.

---

## 📋 Table of Contents

1. [Testing Philosophy](#testing-philosophy)
2. [Backend Testing](#backend-testing)
3. [Frontend Testing](#frontend-testing)
4. [Test Patterns & Best Practices](#test-patterns--best-practices)
5. [Coverage Strategy](#coverage-strategy)
6. [CI/CD Integration](#cicd-integration)
7. [Debugging & Troubleshooting](#debugging--troubleshooting)

---

## 🎯 Testing Philosophy

```yaml
testing_pyramid:
  - unit_tests: 70% (Fast, Isolated, Many)
  - integration_tests: 20% (Medium speed, API/DB interactions)
  - e2e_tests: 10% (Slow, Full user flows, Few)

core_principles:
  - write_tests_first: TDD approach khi có thể
  - test_behavior_not_implementation: Test what, not how
  - keep_tests_independent: Mỗi test phải chạy độc lập
  - make_tests_readable: Test = Living documentation
  - fail_fast: Test phải fail nhanh và rõ ràng

quality_gates:
  - all_tests_pass: 100% pass rate required
  - coverage_threshold: > 80% (overall)
  - coverage_priority:
      - auth: 95%
      - payment: 95%
      - core_business: 90%
      - utils: 70%
  - no_flaky_tests: Retry logic chỉ cho network issues
  - performance: Unit tests < 5s, Integration < 30s, E2E < 5min
```

---

## 🔧 Backend Testing 

## 1. Kiến trúc thư mục Kiểm thử (Testing Architecture)

Mọi tệp kiểm thử nên được bố trí ở thư mục gốc `tests/` của backend-api:
```
tests/
├── integration/         # API Tests (Các route như /api/v1/users, /api/v1/admin, /api/v1/jobs)
├── repository/          # Tương tác Database Mock (Testing Query/Schema)
├── unit/                # Test functions và Logic nghiệp vụ đơn lẻ
│   ├── middleware/      # Các hook, middleware độc lập
│   └── plugins/         # Fastify Plugins
├── services/            # Kiểm thử các Business Logic Services (e.g. CacheService)
└── helpers/             # Chứa Utilities sinh test data (Fixtures) và kết nối DB
    ├── auth-helper.ts   # Tạo user mẫu, JWT fake
    ├── mock-db.ts       # Class giả lập CSDL
    └── test-db.ts       # Utility tự động fallback DB
```

---

## 2. Chuẩn bị môi trường & Mock Database

Hệ thống đang tích hợp kiến trúc **Smart Fallback** để:
1. Ưu tiên **MockDatabase** thay vì cần kết nối trực tiếp đến MySQL local host.
2. Tự động sử dụng **In-Memory Cache** nếu không kết nối được Redis.

Do vậy bạn không cần tốn thời gian spin-up service SQL hay Redis để chạy bộ test cơ bản.

- Phải lấy đối tượng Database từ hàm `getTestDb()`.
- Phải dùng hàm `cleanupTestDb()` ở móc `beforeEach` hoặc tùy ngữ cảnh để làm sạch trạng thái, tránh rớt (leak) dữ liệu từ test này sang test khác.

**Ví dụ:**
```typescript
import { getTestDb, cleanupTestDb } from '../helpers/test-db';

beforeEach(async () => {
    await cleanupTestDb(); // Xóa sạch dữ liệu trước mỗi lần test
});
```

---

## 3. Quản lý Dữ liệu Mẫu (Fixtures & Factories)

Sử dụng trực tiếp các file Utilities đã viết thay vì define fake data hỗn loạn. Hệ thống Destructuring Mock Database đảm bảo các field thiết yếu (`insertId`, `affectedRows`) hoạt động chuẩn 100% như Database SQL thực tế.

**Cách tạo người dùng:**
```typescript
import { createTestUser, createTestAdmin } from '../helpers/auth-helper';

// Mặc định tạo user random
const testUser = await createTestUser(); 

// Hoặc khởi tạo user theo ý muốn
const testUserCustom = await createTestUser({ email: 'fake@example.com', name: 'John Doe' });
```

---

## 4. Kiểm định HTTP Route chuẩn xác

- Không viết test cho những Endpoints không tồn tại trên hệ thống code sản xuất (`src/routes/*`). Phải ánh xạ đúng HTTP method và URL. 
- (VD: Trong route không có `/api/v1/users/profile`, thì không tự suy đoán mà thay vào đó test `GET /api/v1/users/:id`).
- Để giả lập HTTP calls tới Back-end, sử dụng `app.inject()` của Fastify:

```typescript
const response = await app.inject({
  method: 'POST',
  url: '/api/v1/users/login',
  payload: {
    email: testUser.email,
    password: 'password123'
  }
});

expect(response.statusCode).toBe(200);
const body = JSON.parse(response.payload);
```

---

## 5. Xử lý Token (Authentication & Authorization)

Các route bảo mật đều yêu cầu Bearer JWT format. Token phải đồng bộ với Payload trả về ở Service (ví dụ JSON có chứa field `token`, `refreshToken`). 

Dùng helper `createTestUserToken` / `createTestAdminToken` để tạo Authorization header thủ công khi gọi API:
```typescript
import { createTestAdminToken } from '../helpers/auth-helper';

const adminToken = createTestAdminToken(testAdmin); // Lấy mock token

const res = await app.inject({
    method: 'GET',
    url: '/api/v1/admin/blocked-ips',
    headers: {
        'Authorization': `Bearer ${adminToken}` // <- Gắn Bearer chuẩn vào header 
    }
});
```

---

## 6. Lệnh chạy và xem kết quả (Command Line)

Hệ thống được thiết kế bằng **Vitest**, nhẹ và nhanh hơn Jest.

### Lệnh Runner:
- Chạy **cụ thể 1 file test**: 
  `npx vitest run tests/integration/users.api.test.ts`
- Chạy hệ thống **CI/CD** một mạch tới cùng (Pass or Fail flag): 
  `npm run test:all`
- Chạy **Test Runner UI mode**:
  `npx vitest --ui`

### Lệnh Static Analysis (Bắt buộc trước khi Push/Review):
Mã nguồn phải đạt trạng thái **"Xanh"** về kiểu dữ liệu và cú pháp để đảm bảo độ bền vững (Clean Code):

```bash
# 1. Kiểm tra lỗi TypeScript (Kết quả mong đợi: 0 error)
npm run type-check

# 2. Kiểm tra lỗi Code Style / Linting (Kết quả mong đợi: 0 error)
npm run lint
```

---

## 7. Kiểm thử Caching & Redis

Hệ thống sử dụng `CacheService` hợp nhất. Khi kiểm thử, bạn có thể:
1. **Để mặc định**: Hệ thống tự dùng Memory Cache (không cần Redis).
2. **Mocking**: Nếu muốn kiểm tra hành vi "Cache Hit/Miss" mà không phụ thuộc vào trạng thái cache thực tế.

**Ví dụ Mocking CacheService:**
```typescript
import { cacheService } from '../../services/cache.service';

vi.spyOn(cacheService, 'getOrSet').mockResolvedValue(mockData);
```

**Kiểm tra tính năng nâng cao:**
- **Single-Flight**: Kiểm tra xem repository có bị gọi nhiều lần không khi có nhiều request đồng thời (Dùng `vi.spyOn` trên Repository).
- **XFetch**: Kiểm tra việc refresh cache sớm dựa trên xác suất (Có thể dùng `vi.setSystemTime` để giả lập thời gian trôi qua).

---

## 🎨 Frontend Testing

### 1. Component Testing (Vitest + React Testing Library)

```yaml
component_test_structure:
  - location: __tests__/components/
  - tool: Vitest + @testing-library/react
  - target: UI components, hooks, utilities

test_patterns:
  - render_component: render(<Component {...props} />)
  - user_interactions: fireEvent.click, userEvent.type
  - assertions: screen.getByRole, expect(element).toBeInTheDocument()
```

**Example: Button Component Test**
```typescript
// __tests__/components/Button.test.tsx
import { render, screen, fireEvent } from '@testing-library/react';
import { Button } from '@/components/Button';

describe('Button Component', () => {
  it('renders with correct text', () => {
    render(<Button>Click me</Button>);
    expect(screen.getByRole('button', { name: /click me/i })).toBeInTheDocument();
  });

  it('calls onClick handler when clicked', () => {
    const handleClick = vi.fn();
    render(<Button onClick={handleClick}>Click me</Button>);
    
    fireEvent.click(screen.getByRole('button'));
    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it('is disabled when disabled prop is true', () => {
    render(<Button disabled>Click me</Button>);
    expect(screen.getByRole('button')).toBeDisabled();
  });
});
```

### 2. Server Component Testing

```typescript
// __tests__/app/jobs/page.test.tsx
import { render, screen } from '@testing-library/react';
import JobsPage from '@/app/jobs/page';

// Mock fetch
global.fetch = vi.fn(() =>
  Promise.resolve({
    ok: true,
    json: () => Promise.resolve({ data: [{ id: 1, title: 'Job 1' }] }),
  })
) as any;

describe('Jobs Page', () => {
  it('fetches and displays jobs', async () => {
    const page = await JobsPage();
    render(page);
    
    expect(screen.getByText('Job 1')).toBeInTheDocument();
  });
});
```

### 3. Server Action Testing

```typescript
// __tests__/actions/job.actions.test.ts
import { createJob } from '@/app/actions/job.actions';

describe('createJob Server Action', () => {
  it('validates input and returns error for invalid data', async () => {
    const formData = new FormData();
    formData.append('title', 'ab'); // Too short
    
    const result = await createJob(formData);
    
    expect(result.success).toBe(false);
    expect(result.error).toBe('Validation failed');
  });

  it('creates job successfully with valid data', async () => {
    const formData = new FormData();
    formData.append('title', 'Software Engineer');
    formData.append('description', 'Great opportunity');
    formData.append('salary', '100000');
    
    const result = await createJob(formData);
    
    expect(result.success).toBe(true);
    expect(result.data).toHaveProperty('id');
  });
});
```

### 4. E2E Testing (Playwright)

```yaml
e2e_test_structure:
  - location: e2e/
  - tool: Playwright
  - target: Critical user flows (login, checkout, job application)

test_strategy:
  - run_on: Staging environment
  - frequency: Before production deploy
  - parallelization: 4 workers
  - environment_handling:
      - data_reset: Trực tiếp xóa và re-seed database trước khi chạy bộ test.
      - test_isolation: Mỗi worker sử dụng một prefix dữ liệu riêng để tránh conflict.
      - parallel_conflict_handling: Lock tài nguyên quan trọng hoặc dùng unique IDs ngẫu nhiên.
```

**Example: Job Application Flow**
```typescript
// e2e/job-application.spec.ts
import { test, expect } from '@playwright/test';

test.describe('Job Application Flow', () => {
  test('user can apply to a job', async ({ page }) => {
    // 1. Login
    await page.goto('/login');
    await page.fill('input[name="email"]', 'test@example.com');
    await page.fill('input[name="password"]', 'password123');
    await page.click('button[type="submit"]');
    
    // 2. Navigate to job
    await page.goto('/jobs/1');
    await expect(page.locator('h1')).toContainText('Software Engineer');
    
    // 3. Apply
    await page.click('button:has-text("Apply Now")');
    await page.fill('textarea[name="coverLetter"]', 'I am interested...');
    await page.click('button:has-text("Submit Application")');
    
    // 4. Verify success
    await expect(page.locator('.toast')).toContainText('Application submitted');
  });
});
```

### 5. Accessibility Testing

```typescript
// __tests__/a11y/JobCard.test.tsx
import { render } from '@testing-library/react';
import { axe, toHaveNoViolations } from 'jest-axe';
import { JobCard } from '@/components/JobCard';

expect.extend(toHaveNoViolations);

describe('JobCard Accessibility', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(<JobCard job={mockJob} />);
    const results = await axe(container);
    
    expect(results).toHaveNoViolations();
  });
});
```

---

## 📐 Test Patterns & Best Practices

### 1. AAA Pattern (Arrange-Act-Assert)

```typescript
describe('UserService.createUser', () => {
  it('creates user with hashed password', async () => {
    // Arrange: Setup test data and dependencies
    const userData = { email: 'test@example.com', password: 'password123' };
    const mockDb = new MockDatabase();
    const userService = new UserService(mockDb);
    
    // Act: Execute the function under test
    const user = await userService.createUser(userData);
    
    // Assert: Verify the outcome
    expect(user.email).toBe(userData.email);
    expect(user.password).not.toBe(userData.password); // Should be hashed
    expect(user.password).toMatch(/^\$2[aby]\$/); // Bcrypt format
  });
});
```

### 2. Test Naming Convention

```yaml
naming_pattern: "should [expected behavior] when [condition]"

examples:
  - "should return 200 when user is authenticated"
  - "should throw ValidationError when email is invalid"
  - "should update job status when admin approves"

avoid:
  - "test1", "test2" (meaningless)
  - "it works" (too vague)
  - "testCreateUser" (redundant 'test' prefix)
```

### 3. Test Isolation

```typescript
// ❌ BAD: Tests depend on each other
let userId: number;

it('creates user', async () => {
  const user = await createUser({ email: 'test@example.com' });
  userId = user.id; // Shared state!
});

it('updates user', async () => {
  await updateUser(userId, { name: 'John' }); // Depends on previous test
});

// ✅ GOOD: Each test is independent
describe('User CRUD', () => {
  let testUser: User;
  
  beforeEach(async () => {
    testUser = await createTestUser(); // Fresh user for each test
  });
  
  afterEach(async () => {
    await cleanupTestDb(); // Clean state
  });
  
  it('updates user name', async () => {
    const updated = await updateUser(testUser.id, { name: 'John' });
    expect(updated.name).toBe('John');
  });
});
```

### 4. Mock Strategy

```yaml
mock_guidelines:
  - mock_external_dependencies: APIs, databases, file system
  - dont_mock_what_you_own: Test real code when possible
  - use_test_doubles:
      - stub: Returns predefined data
      - spy: Records calls for verification
      - mock: Full behavior replacement

tools:
  - vitest: vi.fn(), vi.mock(), vi.spyOn()
  - msw: Mock Service Worker for HTTP requests
```

**Example: Mocking External API**
```typescript
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';

const server = setupServer(
  http.get('https://api.example.com/jobs', () => {
    return HttpResponse.json({ data: [{ id: 1, title: 'Job 1' }] });
  })
);

beforeAll(() => server.listen());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

it('fetches jobs from API', async () => {
  const jobs = await fetchJobs();
  expect(jobs).toHaveLength(1);
});
```

---

## 📊 Coverage Strategy

```yaml
coverage_targets:
  - overall: > 80%
  - critical_paths:
      - auth: 95%
      - payments: 95%
      - core_business: 90%
  - new_code: 100% (enforce in PR checks)
  - utils: 70%

coverage_commands:
  - generate_report: npm run test:coverage
  - view_html: open coverage/index.html
  - check_threshold: npm run test:coverage -- --coverage.thresholds.lines=80

exclude_from_coverage:
  - config files (*.config.js)
  - type definitions (*.d.ts)
  - test files (__tests__/*)
  - generated code (migrations/*)

coverage_metrics:
  - lines: % of executable lines covered
  - branches: % of if/else branches covered
  - functions: % of functions called
  - statements: % of statements executed
```

**Coverage Report Example**
```bash
npm run test:coverage

# Output:
# File                | % Stmts | % Branch | % Funcs | % Lines
# --------------------|---------|----------|---------|--------
# All files           |   85.2  |   78.4   |   90.1  |   85.2
#  src/services       |   92.3  |   85.6   |   95.0  |   92.3
#   user.service.ts   |   95.0  |   90.0   |  100.0  |   95.0
#   job.service.ts    |   89.5  |   81.2   |   90.0  |   89.5
```

---

## 🔄 CI/CD Integration

```yaml
ci_pipeline:
  - stage_1_pre_commit:
      - hook: husky + lint-staged
      - actions:
          - npm run lint
          - npm run type-check
      - duration: < 10s
  
  - stage_2_pre_push:
      - hook: husky pre-push
      - actions:
          - npm run test:unit
      - duration: < 30s
  
  - stage_3_pr_pipeline:
      - trigger: Pull Request opened/updated
      - actions:
          - npm run test:all
          - npm run test:coverage
          - npm run build
          - lighthouse-ci (frontend)
      - duration: < 5min
      - fail_conditions:
          - any test fails
          - coverage < 80%
          - build fails
  
  - stage_4_pre_deploy:
      - trigger: Merge to main
      - actions:
          - npm run test:e2e (on staging)
          - smoke tests (critical flows)
      - duration: < 10min

parallelization:
  - vitest: --pool=threads --poolOptions.threads.maxThreads=4
  - playwright: --workers=4
```

**GitHub Actions Example**
```yaml
# .github/workflows/test.yml
name: Test Suite

on: [pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '20'
      
      - name: Install dependencies
        run: npm ci
      
      - name: Type check
        run: npm run type-check
      
      - name: Lint
        run: npm run lint
      
      - name: Unit tests
        run: npm run test:unit
      
      - name: Integration tests
        run: npm run test:integration
      
      - name: Coverage
        run: npm run test:coverage
      
      - name: Upload coverage
        uses: codecov/codecov-action@v3
```

---

## 🐛 Debugging & Troubleshooting

### 1. Debug Strategies

```yaml
debugging_tools:
  - vitest_ui: npx vitest --ui (Visual test runner)
  - vscode_debugger: Set breakpoints in .vscode/launch.json
  - console_logs: Use console.log() sparingly, prefer debugger
  - test_only: Use it.only() to focus on single test

vscode_launch_config:
  # .vscode/launch.json
  {
    "type": "node",
    "request": "launch",
    "name": "Debug Vitest Tests",
    "runtimeExecutable": "npm",
    "runtimeArgs": ["run", "test:debug"],
    "console": "integratedTerminal"
  }
```

**Debug Single Test**
```typescript
// Focus on one test
it.only('should debug this specific test', async () => {
  debugger; // Breakpoint here
  const result = await someFunction();
  console.log('Result:', result);
  expect(result).toBe(expected);
});
```

### 2. Common Pitfalls

```yaml
pitfall_1_async_timing:
  problem: Test passes/fails randomly
  cause: Not awaiting async operations
  solution: Always await promises, use waitFor() for UI updates
  
  # ❌ BAD
  it('fetches data', () => {
    fetchData(); // Not awaited!
    expect(data).toBeDefined(); // Fails randomly
  });
  
  # ✅ GOOD
  it('fetches data', async () => {
    await fetchData();
    expect(data).toBeDefined();
  });

pitfall_2_shared_state:
  problem: Tests fail when run together but pass individually
  cause: Tests sharing mutable state
  solution: Use beforeEach/afterEach to reset state
  
  # ✅ GOOD
  beforeEach(async () => {
    await cleanupTestDb();
    testUser = await createTestUser();
  });

pitfall_3_mock_leakage:
  problem: Mocks from one test affect others
  cause: Not resetting mocks between tests
  solution: Use afterEach(() => vi.clearAllMocks())
  
  # ✅ GOOD
  afterEach(() => {
    vi.clearAllMocks();
    vi.restoreAllMocks();
  });

pitfall_4_hardcoded_values:
  problem: Tests break when data changes
  cause: Using magic numbers/strings
  solution: Use factories and constants
  
  # ❌ BAD
  expect(user.id).toBe(123);
  
  # ✅ GOOD
  expect(user.id).toBe(testUser.id);

pitfall_5_testing_implementation:
  problem: Tests break on refactoring
  cause: Testing internal implementation details
  solution: Test public API and behavior
  
  # ❌ BAD
  expect(component.state.isLoading).toBe(true);
  
  # ✅ GOOD
  expect(screen.getByText('Loading...')).toBeInTheDocument();
```

### 3. Flaky Test Handling

```yaml
flaky_test_definition:
  - Test that sometimes passes, sometimes fails
  - Usually caused by: timing issues, race conditions, external dependencies

identification:
  - Run tests multiple times: npm run test -- --repeat=10
  - Check CI/CD history for intermittent failures
  - Look for tests with setTimeout, setInterval, network calls

solutions:
  - increase_timeouts:
      - vi.setConfig({ testTimeout: 10000 })
      - await waitFor(() => expect(...), { timeout: 5000 })
  
  - stabilize_timing:
      - Use vi.useFakeTimers() for time-dependent code
      - Use waitFor() instead of fixed delays
  
  - mock_external_deps:
      - Mock network requests with MSW
      - Mock Date.now() for time-sensitive tests
  
  - retry_strategy:
      - Only for E2E tests with network issues
      - test.describe.configure({ retries: 2 })

quarantine_process:
  - If test is consistently flaky:
      1. Mark with it.skip() temporarily
      2. Create GitHub issue to fix
      3. Fix root cause (don't just increase timeout)
      4. Re-enable test
```

### 4. Performance Optimization

```yaml
slow_test_optimization:
  - identify_slow_tests:
      - npm run test -- --reporter=verbose
      - Look for tests > 1s
  
  - optimization_techniques:
      - parallel_execution: vitest --pool=threads
      - reduce_setup: Move expensive setup to beforeAll()
      - mock_heavy_operations: Mock file I/O, network calls
      - use_test_db: Prefer MockDatabase over real MySQL
  
  - example:
      # ❌ SLOW: Real DB + Sequential
      beforeEach(async () => {
        await db.migrate.latest();
        await db.seed.run();
      });
      
      # ✅ FAST: Mock DB + Parallel
      beforeAll(() => {
        mockDb = new MockDatabase();
      });
      
      beforeEach(() => {
        mockDb.reset();
      });
```

### 5. Test Maintenance

```yaml
maintenance_checklist:
  - weekly:
      - Review flaky tests in CI/CD
      - Update test data factories
      - Check coverage trends
  
  - monthly:
      - Audit test suite performance
      - Remove obsolete tests
      - Update testing dependencies
  
  - per_feature:
      - Add tests for new code (TDD)
      - Update tests for changed behavior
      - Remove tests for deleted code

test_documentation:
  - Use descriptive test names
  - Add comments for complex setup
  - Document test data factories
  - Keep README.md updated with test commands
```

---

## 📚 Advanced Testing Techniques

### 1. Property-Based Testing (fast-check)

```typescript
import fc from 'fast-check';

describe('User validation', () => {
  it('should validate any email format', () => {
    fc.assert(
      fc.property(fc.emailAddress(), (email) => {
        const result = validateEmail(email);
        expect(result.isValid).toBe(true);
      })
    );
  });
  
  it('should reject invalid emails', () => {
    fc.assert(
      fc.property(fc.string(), (str) => {
        fc.pre(!str.includes('@')); // Precondition: no @ symbol
        const result = validateEmail(str);
        expect(result.isValid).toBe(false);
      })
    );
  });
});
```

### 2. Snapshot Testing

```typescript
import { render } from '@testing-library/react';
import { JobCard } from '@/components/JobCard';

describe('JobCard Snapshots', () => {
  it('matches snapshot for published job', () => {
    const { container } = render(<JobCard job={publishedJob} />);
    expect(container).toMatchSnapshot();
  });
  
  // Update snapshots: npm run test -- -u
});
```

### 3. Performance Testing (Load & Stress)

#### 3.1 Unit-level Performance
```typescript
describe('Job search performance', () => {
  it('should return results within 100ms', async () => {
    const start = Date.now();
    const results = await searchJobs({ query: 'engineer' });
    const duration = Date.now() - start;
    
    expect(duration).toBeLessThan(100);
    expect(results.length).toBeGreaterThan(0);
  });
});
```

#### 3.2 System-level (k6 Load Test)
```javascript
// tests/performance/load-test.js
import http from 'k6/http';
import { sleep, check } from 'k6';

export const options = {
  stages: [
    { duration: '2m', target: 100 }, // Ramp-up to 100 users
    { duration: '5m', target: 100 }, // Stay at 100 users
    { duration: '2m', target: 0 },   // Ramp-down
  ],
  thresholds: {
    http_req_duration: ['p(95)<200'], // 95% of requests < 200ms
  },
};

export default function () {
  const res = http.get('https://api.example.com/v1/jobs');
  check(res, { 'status is 200': (r) => r.status === 200 });
  sleep(1);
}
```

### 4. Edge Cases & Reliability

```yaml
edge_case_scenarios:
  - race_conditions: 
      test: Gửi 10 request update cùng 1 lúc cho 1 bản ghi.
      expect: Dữ liệu cuối cùng phải nhất quán (optimistic locking).
  
  - concurrent_update:
      test: Hai user cùng edit một job.
      expect: User sau phải nhận lỗi 409 Conflict hoặc handle merge.
  
  - retry_logic:
      test: Mock API external lỗi 2 lần đầu, thành công lần 3.
      expect: Function phải tự retry và trả về kết quả đúng sau lần 3.
```

### 5. Contract Testing (API)

```typescript
import { z } from 'zod';

const JobResponseSchema = z.object({
  data: z.object({
    id: z.number(),
    title: z.string(),
    status: z.enum(['draft', 'published', 'closed']),
    created_at: z.string().datetime(),
  }),
});

describe('Job API Contract', () => {
  it('returns data matching schema', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/api/v1/jobs/1',
    });
    
    const parsed = JobResponseSchema.safeParse(JSON.parse(response.payload));
    expect(parsed.success).toBe(true);
  });
});
```

### 6. Security Testing

```yaml
security_test_scenarios:
  - brute_force_login:
      action: Gửi 100 login requests sai password từ 1 IP.
      expect: Hệ thống phải block IP hoặc yêu cầu Captcha sau 5 lần.
  
  - rate_limit_test:
      action: Spam API /search liên tục 200 lần/giây.
      expect: Trả về status 429 Too Many Requests.
  
  - input_injection:
      action: Gửi payload chứa SQL injection hoặc XSS script.
      expect: Validator phải reject hoặc sanitize sạch sẽ, không thực thi script.

### 7. Performance & Resilience Testing

```yaml
performance_resilience_scenarios:
  - cache_hit_test:
      action: Gọi API GET 2 lần liên tiếp cho cùng 1 resource.
      expect: Lần 2 phải nhanh hơn và có Header `X-Cache: HIT`.
  
  - cache_invalidation:
      action: Gọi GET (Cache HIT) -> Gọi UPDATE -> Gọi GET lại.
      expect: Lần GET cuối phải trả về dữ liệu mới (Cache đã bị xóa).
  
  - redis_fallback:
      action: Stop container Redis (`docker stop backend-redis`) -> Gọi API.
      expect: App KHÔNG sập, vẫn trả về dữ liệu (Fallback sang In-Memory Cache).
  
  - cache_metrics:
      action: Thực hiện các thao tác cache -> Gọi `/health/cache/report`.
      expect: Tỷ lệ Hit Rate và các chỉ số được cập nhật chính xác.
```
```

💡 **Lời khuyên để áp dụng Workflow này hiệu quả:**

-   **Sử dụng lệnh `npm run test:all` thường xuyên**: Trước khi push code, hãy chạy lệnh này để đảm bảo mọi thứ vẫn "Xanh".
-   **Tận dụng Vitest UI (`npx vitest --ui`)**: Giao diện trực quan này sẽ giúp bạn dễ dàng debug và xem trực tiếp các test case đang chạy.
-   **Đừng bỏ qua `type-check`**: Với một sinh viên IT đang làm Full-stack như Bảo, việc đảm bảo 0 lỗi TypeScript (`npm run type-check`) là cách tốt nhất để tránh các lỗi logic ngớ ngẩn ở runtime.

---

## 🔗 Tài liệu liên quan
- [[Backend Development Guide]] | [[Frontend Development Guide]] | [[CI/CD Pipeline]]

> **Status**: Production Ready | **Coverage**: 85%+ | **Last Updated**: 23/04/2026
*Tags: #testing #workflow #vitest #playwright #backend #frontend*
