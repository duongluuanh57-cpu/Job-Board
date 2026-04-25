# Skill: Error Tracking & Monitoring

## 👁️ Observability Patterns

### 1. Sentry Integration
Tích hợp Sentry để bắt lỗi Runtime và Performance issues.

```typescript
// src/components/ErrorBoundary.tsx
import * as Sentry from "@sentry/nextjs";

export const MyErrorBoundary = ({ children }) => (
  <Sentry.ErrorBoundary fallback={<p>An error occurred</p>}>
    {children}
  </Sentry.ErrorBoundary>
);
```

### 2. Contextual Logging
Gắn thêm thông tin context vào log để dễ dàng debug.
```typescript
Sentry.setContext("user_preferences", {
  theme: "dark",
  language: "vi",
});

Sentry.captureException(error);
```

### 3. User Feedback Dialog
Sử dụng `Sentry.showReportDialog()` khi ứng dụng crash để người dùng có thể gửi thêm thông tin chi tiết.

## ✅ Quality Standards
- 100% các trang quan trọng phải được bao bọc bởi **Error Boundary**.
- Monitor chỉ số **LCP** và **INP** thông qua Sentry Performance Dashboard.
