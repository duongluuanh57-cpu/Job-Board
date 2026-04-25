# 🔐 Security and Authentication

#frontend #security #auth #jwt #nextjs

> **Status**: Production Ready | **Last Updated**: 21/04/2026

## 1. Authentication Strategy (JWT)

- **Storage**: `localStorage` cho Access Token, `httpOnly cookie` cho Persistence nếu cần.
- **Persistence**: Token được tự động gắn vào Header của mọi request thông qua `apiClient`.
- **Session**: Tự động chuyển hướng về `/login` nếu token hết hạn thông qua `lib/proxy.ts`.

---

## 2. Protected Routes

Sử dụng Middleware hoặc Layout-level guards:
- **Server-side Guard**: Kiểm tra cookie trong `layout.tsx` (RSC).
- **Client-side Guard**: Sử dụng hook `useAuth` để bảo vệ các component tương tác.

---

## 3. Bot Protection (Cloudflare Turnstile)

Tích hợp xác thực không xâm lấn cho các form quan trọng (Login, Register).
- **Client**: `@marsidev/react-turnstile`.
- **Server Verification**: `verifyTurnstileToken` function.

---

## 4. Security Headers (CSP)

Cấu hình Content Security Policy nghiêm ngặt trong `next.config.ts`:
```typescript
{
  key: 'Content-Security-Policy',
  value: "default-src 'self'; script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com; ..."
}
```

---

## 5. XSS & CSRF Prevention

- Sanitize mọi đầu vào từ người dùng.
- Sử dụng `dangerouslySetInnerHTML` một cách cực kỳ hạn chế và chỉ với dữ liệu đã qua xử lý.
- Tận dụng `Strict-Transport-Security` và `X-Content-Type-Options`.

---
> Xem thêm: [[Frontend Architecture]] | [[Backend API Reference]]
