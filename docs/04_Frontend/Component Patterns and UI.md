# 🧩 Component Patterns and UI

#frontend #react #components #patterns #gsap #animation

> **Status**: Production Ready | **Last Updated**: 21/04/2026

## 1. Unified Component Structure

Dự án sử dụng cấu trúc thư mục phẳng cho `src/components` để tối ưu hóa tốc độ tìm kiếm và phát triển, nhưng vẫn tuân thủ logic phân cấp của triết lý **Atomic Design**:
- **Atoms/Molecules**: `form-input.tsx`, `toast.tsx`.
- **Organisms/Sections**: `job-card.tsx`, `hero-section.tsx`, `trending-jobs-section.tsx`.
- **Containers**: `admin-navbar.tsx`, `admin-sidebar.tsx`.

---

## 2. Server vs Client Components

- **Server Components (Default)**: Dùng cho Fetching data, SEO content. Giảm dung lượng JS tải xuống client.
- **Client Components ('use client')**: Dùng cho Interactivity, Hooks (useState, useEffect), Browser APIs.

---

## 3. High Performance Animations (GSAP)

Dự án sử dụng GSAP cho các hiệu ứng chuyển động cao cấp:
- **ScrollTrigger**: Trigger animation khi scroll tới element.
- **FadeIn / SlideIn**: Các hiệu ứng xuất hiện mềm mại.
- **Stagger**: Tạo hiệu ứng "thác đổ" cho danh sách.

---

## 4. Reusable Patterns

### Memoization
- Dùng `React.memo` cho các component trong list (`JobCard`).
- Dùng `useMemo` cho các tính toán lọc/sắp xếp dữ liệu phức tạp.

### Compound Components
- Sử dụng cho `Tabs`, `Accordion`, `Modal` để tăng tính linh hoạt khi sử dụng.

### Error Boundaries
- Bọc các phần không ổn định của UI để tránh sụp đổ toàn bộ ứng dụng.

---
> Xem thêm: [[Design System]] | [[Performance and Optimization]]
