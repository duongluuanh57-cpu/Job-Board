# 🎨 Frontend Development - Complete Guide

#frontend #workflow #guide #nextjs #react #typescript

> **Purpose:** Single source of Truth cho frontend development. Ưu tiên Server Components, Tối ưu Performance & SEO mặc định.

---

## 🏗️ Workflow: Feature Implementation Loop

Khi triển khai một Page hoặc Component mới, thực hiện theo đúng trình tự sau:

```yaml
feature_build_steps:
  - step: architecture_decision
    action:
      - Phân rã UI thành Server Components (Static/Data) & Client Components (Interactive).
      - Xác định Data Fetching strategy (SSR vs Client-side SWR/Query).

  - step: data_modeling
    action:
      - Định nghĩa Zod Schema cho API Response & Form Input.
      - Tạo các Type/Interface tương ứng trong @/types.

  - step: server_layer (App Router)
    action:
      - Tạo page.tsx (Server Component) để fetch data chính.
      - Triển khai loading.tsx (Skeleton) & error.tsx (Boundary).

  - step: component_layer (Atomic Design)
    action:
      - Xây dựng UI Components dùng Vanilla CSS / Tailwind.
      - Gắn Client logic ('use client') cho các tương tác người dùng.

  - step: state_&_logic
    action:
      - Dùng Server Actions cho các thao tác ghi (Mutations).
      - Dùng Zustand cho Global UI state hoặc React Query cho Client-side cache.

  - step: validation_&_test
    action:
      - run_static_checks:
          - npm run type-check (0 TS errors required)
          - npm run lint (0 ESLint errors required)
      - run_tests:
          - npm run test:unit (Component tests with Vitest/Jest)
          - npm run test:e2e (Playwright/Cypress for critical flows)
      - performance_checks:
          - npm run build (check bundle size)
          - lighthouse_ci (Target: Performance > 90, Accessibility > 95)
      - visual_checks:
          - responsive_design (mobile, tablet, desktop)
          - hydration_consistency (no mismatches)
          - dark_mode_support (if applicable)
      - if_fail:
          - fix_types (TSC errors)
          - fix_lint (ESLint issues)
          - fix_tests (failing test cases)
          - optimize_bundle (code splitting, lazy loading)
          - retry
```

---

## 🛠️ Execution Engine: Page Lifecycle

Mọi Page load phải tuân thủ luồng thực thi sau:

```yaml
page_lifecycle_flow:
  - step: server_fetch
    action: Fetch data trực tiếp trong Server Component async.
    on_fail: Trả về error.tsx (Boundary) hoặc redirect tới /404.

  - step: streaming_suspense
    action: Wrap các phần fetch chậm trong <Suspense> với fallback Skeleton.

  - step: hydration
    action: React gắn event listeners vào HTML tĩnh từ Server.
    check: Tránh hydration mismatch (không đọc localStorage/window trực tiếp trong render).

  - step: client_interactivity
    action: Thực hiện các hooks (useEffect, useState) và bắt đầu Client-side polling nếu cần.
```

---

## � Error Handling Strategy

Mọi lỗi từ API hoặc Client phải được xử lý nhất quán:

```yaml
error_handling:
  - api_errors:
      strategy: Try-Catch trong Server Components/Actions
      display: error.tsx (Error Boundary) hoặc Toast notification
      logging: Console.error + Sentry/LogRocket (production)

production_monitoring:
  - sentry:
      use_for: Runtime errors, unhandled exceptions, performance tracing
      setup: Sentry.init() trong instrumentation.ts (Next.js 15+)
      capture: Sentry.captureException(error) trong catch blocks
  - logrocket:
      use_for: Session replay, user behavior, network logs
      setup: LogRocket.init('app-id') trong root layout
  - rule: Không để console.error trong production — phải route qua Sentry/LogRocket
  
  - validation_errors:
      strategy: Zod safeParse() + React Hook Form
      display: Inline error messages dưới form fields
  
  - network_errors:
      strategy: React Query retry (3 attempts với exponential backoff)
      display: "Network error, retrying..." Toast
  
  - not_found_errors:
      strategy: Redirect tới /404 hoặc hiển thị Empty State
  
  - unauthorized_errors:
      strategy: Clear auth token + Redirect tới /login

error_boundary_pattern:
  - global_boundary: app/error.tsx (catch-all)
  - route_boundary: app/[route]/error.tsx (specific pages)
  - component_boundary: <ErrorBoundary fallback={<ErrorUI />}>

retry_logic:
  - react_query:
      retry: 3
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000)
  - server_actions:
      manual_retry: useTransition + retry button
```

---

## �🔄 Standard Interaction Workflows

### 1. Form Submission (Server Actions)
```yaml
form_flow:
  - step: client_validation
    action: React Hook Form + Zod check lỗi phía client.
  - step: server_action_call
    action: Gọi Server Action (useTransition để handle loading state).
  - step: cache_invalidation
    action: revalidateTag() hoặc revalidatePath() để refresh dữ liệu.
  - step: feedback
    action: Hiển thị Toast thông báo thành công/thất bại.
```

### 2. Authentication Gate
```yaml
auth_check_flow:
  - step: proxy_layer (Next.js 15+)
    action: Kiểm tra auth_token trong src/lib/proxy.ts.
    if_fail: Redirect tới /login.
  - step: rsc_check
    action: Kiểm tra session trong Server Component trước khi render.
  - step: client_sync
    action: Đồng bộ user state vào Zustand/Context trong useEffect.
  - step: token_refresh (Silent Re-auth)
    action: Tự động refresh token trước khi hết hạn.
    details:
      - Check token expiry trước mỗi API call (axios interceptor hoặc fetch wrapper).
      - Nếu token sắp hết hạn (< 5 phút còn lại): gọi POST /api/auth/refresh.
      - Nếu refresh thành công: lưu token mới vào store + tiếp tục request.
      - Nếu refresh thất bại: clearAuth() + redirect tới /login.
```

---

## 🧠 Rendering Strategy Decision

```yaml
decision_matrix:
  - if: SEO_is_priority & Content_is_static
    then: Server Component (Default)
  - if: User_interaction_intensive (Forms/Modals/Buttons)
    then: Client Component ('use client')
  - if: Data_updates_frequently (Real-time/Dashboard)
    then: Client Component + SWR / React Query
  - if: Heavy_third_party_lib
    then: Dynamic Import (next/dynamic) + ssr:false
```

---

## ⚡ Performance Optimization

Mọi page phải đạt Core Web Vitals tốt:

```yaml
performance_targets:
  - LCP (Largest Contentful Paint): < 2.5s
  - FID (First Input Delay): < 100ms
  - CLS (Cumulative Layout Shift): < 0.1
  - TTI (Time to Interactive): < 3.5s

performance_reality:
  - max_concurrent_users: 5000
  - api_call_per_page: < 5 (tránh waterfall)
  - cache_hit_rate_target: > 80%
  - js_bundle_main: < 200KB gzipped
  - rule: Mỗi page load phải audit bằng Lighthouse trước khi merge PR.

optimization_strategies:
  - code_splitting:
      - Dynamic imports: next/dynamic với ssr: false cho heavy libs
      - Route-based splitting: Automatic với App Router
      - Component-based splitting: React.lazy() cho modals/dialogs
  
  - bundle_optimization:
      - Tree shaking: Import only what you need
      - Bundle analyzer: npm run analyze (check bundle size)
      - Target: Main bundle < 200KB gzipped
  
  - image_optimization:
      - Always use: next/image với width/height
      - Format: WebP/AVIF với fallback
      - Loading: lazy (default) hoặc priority cho hero images
  
  - font_optimization:
      - Use: next/font/google với display: swap
      - Preload: Critical fonts only
  
  - caching_strategy:
      - Static pages: ISR với revalidate
      - Dynamic data: React Query với staleTime
      - API responses: SWR với dedupingInterval

caching_layers:
  - cdn:
      scope: Static assets (JS, CSS, images)
      tool: Vercel Edge / Cloudflare CDN
      ttl: Long-term (immutable hashing)
  - nextjs_isr:
      scope: Server-rendered pages
      strategy: revalidate mỗi 60s hoặc on-demand revalidatePath()
      use_for: Job listings, blog posts, product pages
  - react_query:
      scope: Client-side dynamic data
      staleTime: 5 phút cho data ít thay đổi
      gcTime: 10 phút

cache_invalidation:
  - on_mutation: Gọi queryClient.invalidateQueries(['jobs']) sau khi create/update/delete.
  - on_server_action: Gọi revalidateTag() hoặc revalidatePath() sau Server Action.
  - rule: Không để stale data > 5 phút với data nhạy cảm (giá, trạng thái đơn hàng).

monitoring:
  - lighthouse_ci: Run on every PR
  - real_user_monitoring: Vercel Analytics / Google Analytics
  - bundle_size_tracking: bundlesize package in CI/CD
```

---

## ♿ Accessibility (A11y) Requirements

Mọi component phải đạt WCAG 2.1 Level AA:

```yaml
accessibility_checklist:
  - semantic_html:
      - Use: <button>, <nav>, <main>, <article>, <section>
      - Avoid: <div onClick> (use <button> instead)
  
  - aria_labels:
      - Add: aria-label cho icon-only buttons
      - Add: aria-describedby cho form fields với errors
      - Add: aria-live cho dynamic content updates
  
  - keyboard_navigation:
      - All interactive elements: focusable với Tab
      - Focus indicators: Visible outline (không dùng outline: none)
      - Keyboard shortcuts: Escape để đóng modals
  
  - color_contrast:
      - Text: Minimum 4.5:1 ratio
      - Large text (18px+): Minimum 3:1 ratio
      - Tool: Use WebAIM Contrast Checker
  
  - screen_reader_support:
      - Test with: NVDA (Windows) / VoiceOver (Mac)
      - Skip links: "Skip to main content"
      - Alt text: Descriptive cho mọi images

testing:
  - automated: axe-core / Lighthouse Accessibility audit
  - manual: Keyboard-only navigation test
  - screen_reader: Test critical flows với NVDA/VoiceOver
```

---

## 🧪 Testing Strategy

```yaml
testing_pyramid:
  - unit_tests (70%):
      - Tool: Vitest + React Testing Library
      - Target: Utility functions, hooks, pure components
      - Coverage: > 80%
  
  - integration_tests (20%):
      - Tool: Vitest + MSW (Mock Service Worker)
      - Target: Page flows, form submissions, API interactions
      - Coverage: Critical user journeys
  
  - e2e_tests (10%):
      - Tool: Playwright / Cypress
      - Target: Login, Checkout, Critical business flows
      - Run: On staging before production deploy

test_patterns:
  - component_test:
      - Render component
      - Simulate user interactions (click, type)
      - Assert expected output
  
  - server_action_test:
      - Mock API responses
      - Call server action
      - Assert revalidation called
  
  - accessibility_test:
      - Run axe-core on rendered component
      - Assert no violations

ci_cd_integration:
  - pre_commit: npm run lint + npm run type-check
  - pre_push: npm run test:unit
  - pr_pipeline: npm run test:all + lighthouse-ci
```

---

## 🎨 Design & UI Principles

- **Performance First**: Luôn dùng `next/image` cho mọi loại ảnh.
- **Visual Excellence**:
    - Tránh màu solid đơn điệu, ưu tiên **Gradient Mesh** và **Layered Transparency**.
    - Sử dụng **Framer Motion** cho các micro-animations (entry, hover, exit).
    - Whitespace rộng rãi, font chữ có độ tương phản cao (Outfit, Montserrat, v.v.).

---

## 📝 Coding Templates

### 1. Server Component Template (Data Fetching)
```typescript
// app/jobs/page.tsx
import { Suspense } from 'react';
import { JobList } from '@/components/JobList';
import { JobListSkeleton } from '@/components/JobListSkeleton';

// Server Component - fetch data directly
async function getJobs() {
  const res = await fetch('https://api.example.com/jobs', {
    next: { revalidate: 60 }, // ISR: revalidate every 60s
  });
  
  if (!res.ok) {
    throw new Error('Failed to fetch jobs');
  }
  
  return res.json();
}

export default async function JobsPage() {
  const jobs = await getJobs();
  
  return (
    <main>
      <h1>Available Jobs</h1>
      <Suspense fallback={<JobListSkeleton />}>
        <JobList jobs={jobs} />
      </Suspense>
    </main>
  );
}
```

### 2. Client Component Template (Interactive)
```typescript
// components/JobCard.tsx
'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';

interface JobCardProps {
  job: Job;
}

export function JobCard({ job }: JobCardProps) {
  const [isSaved, setIsSaved] = useState(false);
  
  const handleSave = async () => {
    try {
      const res = await fetch('/api/jobs/save', {
        method: 'POST',
        body: JSON.stringify({ jobId: job.id }),
      });
      
      if (!res.ok) throw new Error('Failed to save job');
      
      setIsSaved(true);
      toast.success('Job saved successfully!');
    } catch (error) {
      toast.error('Failed to save job. Please try again.');
      console.error(error);
    }
  };
  
  return (
    <motion.article
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="job-card"
    >
      <h2>{job.title}</h2>
      <p>{job.description}</p>
      <button 
        onClick={handleSave}
        disabled={isSaved}
        aria-label={isSaved ? 'Job saved' : 'Save job'}
      >
        {isSaved ? 'Saved ✓' : 'Save'}
      </button>
    </motion.article>
  );
}
```

### 3. Server Action Template (Mutations)
```typescript
// app/actions/job.actions.ts
'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';

const createJobSchema = z.object({
  title: z.string().min(3).max(100),
  description: z.string().min(10),
  salary: z.number().positive(),
});

export async function createJob(formData: FormData) {
  // 1. Validate input
  const rawData = {
    title: formData.get('title'),
    description: formData.get('description'),
    salary: Number(formData.get('salary')),
  };
  
  const parsed = createJobSchema.safeParse(rawData);
  if (!parsed.success) {
    return { 
      success: false, 
      error: 'Validation failed', 
      details: parsed.error.errors 
    };
  }
  
  // 2. Call API
  try {
    const res = await fetch('https://api.example.com/jobs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(parsed.data),
    });
    
    if (!res.ok) {
      throw new Error('API request failed');
    }
    
    const job = await res.json();
    
    // 3. Revalidate cache
    revalidatePath('/jobs');
    
    return { success: true, data: job };
  } catch (error) {
    console.error('Create job error:', error);
    return { success: false, error: 'Failed to create job' };
  }
}
```

### 4. React Query Hook Template (Client-side Data)
```typescript
// hooks/useJobs.ts
import { useQuery } from '@tanstack/react-query';

interface UseJobsOptions {
  status?: 'published' | 'draft';
  limit?: number;
}

export function useJobs(options: UseJobsOptions = {}) {
  return useQuery({
    queryKey: ['jobs', options],
    queryFn: async () => {
      const params = new URLSearchParams({
        status: options.status || 'published',
        limit: String(options.limit || 20),
      });
      
      const res = await fetch(`/api/jobs?${params}`);
      if (!res.ok) throw new Error('Failed to fetch jobs');
      
      return res.json();
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
    retry: 3,
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
  });
}

// Usage in component:
// const { data, isLoading, error } = useJobs({ status: 'published' });
```

### 5. Zustand Store Template (Global State)
```typescript
// stores/useAuthStore.ts
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface User {
  id: string;
  email: string;
  role: 'user' | 'admin';
}

interface AuthState {
  user: User | null;
  token: string | null;
  setAuth: (user: User, token: string) => void;
  clearAuth: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      setAuth: (user, token) => set({ user, token }),
      clearAuth: () => set({ user: null, token: null }),
    }),
    {
      name: 'auth-storage', // localStorage key
      partialize: (state) => ({ token: state.token }), // Only persist token
    }
  )
);
```

---

## 🚫 Anti-Pattern Warnings

```yaml
anti_patterns:
  - fetch_in_client_when_rsc_possible:
      problem: Dùng useEffect + fetch() trong Client Component cho data không cần tương tác.
      fix: Chuyển sang Server Component với async/await trực tiếp.
      impact: Tăng TTFB, lộ API keys, không được cache.

  - overusing_useEffect:
      problem: Dùng useEffect cho logic có thể xử lý trong render hoặc event handler.
      fix: Derived state → useMemo. Side effects từ action → dùng trong handler trực tiếp.
      impact: Race conditions, stale closures, khó debug.

  - large_bundle_from_ui_libraries:
      problem: Import toàn bộ thư viện (e.g., import _ from 'lodash').
      fix: Named imports (import { debounce } from 'lodash') hoặc dùng next/dynamic.
      impact: Bundle size tăng hàng trăm KB, LCP tệ.

  - missing_error_boundary:
      problem: Không có error.tsx → crash một component sập toàn bộ page.
      fix: Thêm error.tsx cho mỗi route segment quan trọng.

  - no_loading_skeleton:
      problem: Hiển thị blank/null trong lúc fetch → CLS tăng.
      fix: Luôn có loading.tsx với Skeleton placeholder cùng kích thước.
```

---

## 🔗 Tài liệu liên quan
- [[Backend API Reference]] | [[Design System]] | [[Frontend Architecture]]

> **Status**: Production Ready & Type Safe | **Architecture Score**: 10/10 | **Last Updated**: 21/04/2026
*Tags: #frontend #instruction #workflow #nextjs #react #typescript*
