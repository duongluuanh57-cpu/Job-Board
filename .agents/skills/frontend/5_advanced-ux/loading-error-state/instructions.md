# Skill: Loading & Error States

## ✨ UX Reliability Patterns

### 1. Progressive Loading
- Sử dụng **Skeleton Screens** thay cho Spinner xoay vòng để giảm cảm giác chờ đợi.
- Tận dụng `loading.tsx` của Next.js cho các page-level loading.

### 2. Error Boundaries
- Sử dụng `error.tsx` để bao bọc các route group.
- Cung cấp nút "Retry" cho người dùng khi có lỗi xảy ra.

### 3. Feedback Systems
- **Toast Notifications**: Thông báo nhanh cho các hành động (Success/Error).
- **Inline Validation**: Hiển thị lỗi ngay tại trường nhập liệu của Form.

### 4. Empty States
- Luôn thiết kế UI cho trường hợp "Không có dữ liệu" để tránh màn hình trống.
