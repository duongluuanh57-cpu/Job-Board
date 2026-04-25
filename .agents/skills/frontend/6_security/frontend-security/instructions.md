---
name: frontend-security-best-practices
description: General frontend security principles including CSP, sanitization, and dependency auditing.
---

# Frontend Security Best Practices

## 🛡️ Core Principles

### 1. Browser Security Headers
- **CSP (Content Security Policy)**: Thiết lập chính sách chặt chẽ để ngăn chặn XSS.
  `default-src 'self'; img-src 'self' data:; script-src 'self'; style-src 'self' 'unsafe-inline';`
- **X-Frame-Options**: Ngăn chặn tấn công Clickjacking bằng cách đặt `DENY` hoặc `SAMEORIGIN`.
- **HSTS**: Ép buộc sử dụng HTTPS.

### 2. Input Sanitization
- Luôn sanitize dữ liệu từ người dùng trước khi render vào DOM (tránh dùng `dangerouslySetInnerHTML`).
- Sử dụng thư viện như `DOMPurify` nếu bắt buộc phải render HTML từ người dùng.

### 3. Supply Chain Security
- **Lockfiles**: Luôn commit `package-lock.json` hoặc `pnpm-lock.yaml`.
- **Dependency Audit**: Chạy `npm audit` thường xuyên để phát hiện các thư viện bị lỗi bảo mật.

### 4. Permission Minimization
- Chỉ yêu cầu các quyền (như định vị, thông báo, hoặc kết nối ví) khi thực sự cần thiết.
- Luôn giải thích rõ lý do yêu cầu quyền cho người dùng.

## ✅ Quality Bar
- Các headers bảo mật phải hiện diện.
- Dependency audit phải sạch trước khi release.
- Mọi input từ người dùng đều được validate qua Zod.