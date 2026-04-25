# Skill: Advanced Form Management

## 🔄 Form Patterns

### 1. React Hook Form Integration
- Sử dụng `useForm` để quản lý trạng thái form hiệu quả, giảm thiểu số lần re-render.
- Kết hợp với `@hookform/resolvers/zod` để validate dữ liệu chặt chẽ.

### 2. Field Arrays
- Sử dụng `useFieldArray` cho các form có danh sách động (thêm/bớt item).

### 3. Form State Handling
- Theo dõi `isSubmitting`, `isDirty`, và `isValid` để cung cấp feedback UI kịp thời (disable button, show loading).

### 4. Controlled vs Uncontrolled
- Ưu tiên uncontrolled components (mặc định của RHF) để đạt hiệu năng cao nhất. Chỉ dùng controlled khi thực sự cần thiết.

## ✅ Verification
- Mọi form phải hiển thị lỗi rõ ràng dưới từng field.
- Phải có cơ chế ngăn chặn submit trùng lặp (debounce hoặc disable button).