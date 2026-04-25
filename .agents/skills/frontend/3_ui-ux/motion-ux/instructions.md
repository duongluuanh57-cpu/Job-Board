# Skill: Premium Motion

## 💎 Animation Patterns

### 1. Framer Motion Variants
- Định nghĩa `variants` để quản lý các trạng thái animation phức tạp và có tính hệ thống.
- Sử dụng `initial`, `animate`, và `exit` props để điều khiển lifecycle.

### 2. Shared Layout Animations (`layoutId`)
- Sử dụng `layoutId` để tạo hiệu ứng chuyển cảnh mượt mà giữa các elements khác nhau nhưng cùng định danh.
- Rất hiệu quả cho các hiệu ứng như "magic move" trong UI.

### 3. GSAP Integration
- Sử dụng GSAP cho các animation phức tạp, đặc biệt là **ScrollTrigger**.
- Luôn cleanup GSAP instances trong `useEffect` return function để tránh memory leak.

### 4. Stagger Effects
- Tạo hiệu ứng xuất hiện tuần tự cho danh sách phần tử để tạo cảm giác mượt mà và chuyên nghiệp.

## 🚫 Anti-Patterns
- Animation quá dài (> 500ms) gây cảm giác chậm chạp.
- Chạy animation nặng trên main thread làm giật lag giao diện.