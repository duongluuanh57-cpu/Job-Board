# Skill: Performance & Web Vitals

> **Source:** Frontend Development WorkFlow.md

## 🚀 Optimization Targets
Hệ thống phải đạt các chỉ số Core Web Vitals sau:
- **LCP (Largest Contentful Paint)**: < 2.5s
- **FID (First Input Delay)**: < 100ms
- **CLS (Cumulative Layout Shift)**: < 0.1
- **TTI (Time to Interactive)**: < 3.5s

## 🛠️ Strategies
1. **Image Optimization**: Luôn dùng `next/image` với kích thước xác định, format WebP/AVIF.
2. **Code Splitting**: Sử dụng Dynamic Imports cho các component nặng hoặc Modals.
3. **Bundle Size**: Giữ main bundle < 200KB gzipped. Kiểm tra bằng `npm run analyze`.
4. **Font Optimization**: Sử dụng `next/font` với `display: swap`.

## ✅ Monitoring
- Chạy **Lighthouse** audit trên mỗi PR.
- Theo dõi RUM (Real User Monitoring) qua Vercel Analytics.