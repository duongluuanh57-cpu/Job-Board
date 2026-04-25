# ⚡ Performance and Optimization

#frontend #performance #nextjs #optimization

> **Status**: Production Ready | **Score**: 10/10 | **Last Updated**: 21/04/2026

## 1. Image Optimization

Sử dụng `next/image` thay cho thẻ `<img>` truyền thống để tự động hóa việc tối ưu dung lượng và định dạng.

### Configuration (`next.config.ts`)
```typescript
images: {
  formats: ['image/avif', 'image/webp'],
  deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
  imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
  minimumCacheTTL: 86400 * 30, // 30 days
}
```

### Best Practices
- **Priority**: Dùng cho ảnh Hero/Above-the-fold.
- **Lazy Loading**: Tự động cho ảnh dưới màn hình đầu tiên.
- **Sizes**: Cung cấp hint cho trình duyệt chọn size ảnh phù hợp.

---

## 2. Bundle Management

Duy trì bundle size nhỏ gọn để tăng tốc độ tải trang ban đầu.

### Scripts
- `npm run analyze`: Xem biểu đồ dung lượng các thư viện.
- `npm run check-bundle`: Script tự động kiểm tra vượt ngưỡng.

### Optimization Techniques
- **Dynamic Imports**: `next/dynamic` cho các component nặng (Charts, Modals).
- **Tree Shaking**: Chỉ import function cần thiết thay vì cả thư viện lớn.
- **Route Prefetching**: Next.js tự động prefetch các link trong viewport.

---

## 3. Core Web Vitals Monitoring

Theo dõi các chỉ số trải nghiệm người dùng thực (RUM).

| Metric | Target | Description |
|--------|--------|-------------|
| **LCP** | < 2.5s | Tốc độ hiển thị nội dung chính |
| **INP** | < 200ms | Độ phản hồi khi tương tác |
| **CLS** | < 0.1 | Độ ổn định của giao diện |

---

## 4. GSAP & Animation Performance

- Sử dụng `gsap.context()` để cleanup các animation khi component unmount.
- Ưu tiên animation trên `transform` và `opacity` để kích hoạt GPU Acceleration.
- Dùng `stagger` để tránh thực hiện quá nhiều animation cùng lúc.

---
> Xem thêm: [[Frontend Architecture]] | [[Design System]]
