# Skill: E2E Testing (Playwright)

## 🎭 Automation Patterns

### 1. User Flows
Kiểm tra các luồng đi xuyên suốt ứng dụng (ví dụ: Login -> Search -> Apply).

```typescript
// tests/e2e/auth.spec.ts
import { test, expect } from '@playwright/test';

test('user can login successfully', async ({ page }) => {
  await page.goto('/login');
  await page.fill('input[name="email"]', 'user@example.com');
  await page.fill('input[name="password"]', 'password123');
  await page.click('button[type="submit"]');

  await expect(page).toHaveURL('/dashboard');
  await expect(page.locator('h1')).toContainText('Welcome');
});
```

### 2. Responsive Testing
Kiểm tra giao diện trên nhiều Viewport (Mobile, Tablet, Desktop).

### 3. Visual Regression
Sử dụng `toHaveScreenshot()` để đảm bảo giao diện không bị thay đổi ngoài ý muốn (CSS regression).

## ✅ Best Practices
- **Isolation**: Mỗi test case nên độc lập về dữ liệu (sử dụng database seeding/reset).
- **Selectors**: Ưu tiên dùng `getByRole`, `getByLabel` thay vì CSS classes.
