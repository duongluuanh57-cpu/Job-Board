# Skill: Data Modeling & ERD Design

## 🏛️ Database Design Principles

### 1. Normalization (Chuẩn hóa)
- **1NF**: Nguyên tử hóa dữ liệu.
- **2NF**: Loại bỏ phụ thuộc từng phần.
- **3NF**: Loại bỏ phụ thuộc bắc cầu.
- **Lưu ý**: Có thể "phi chuẩn hóa" (Denormalization) một cách có kiểm soát cho các bảng Analytics để tăng tốc độ đọc.

### 2. Relationship Types
- **One-to-One**: Dùng cho mở rộng bảng (Profile, Settings).
- **One-to-Many**: Quan hệ cha-con (User -> Jobs).
- **Many-to-Many**: Quan hệ n-n (Jobs -> Skills), cần bảng trung gian.

### 3. Data Integrity
- Sử dụng **Foreign Keys** để duy trì tính nhất quán.
- Thiết lập cơ chế `ON DELETE CASCADE` hoặc `SET NULL` phù hợp.
- Sử dụng **Triggers** cho các logic toàn vẹn phức tạp (tuy nhiên nên hạn chế để dễ debug).

### 4. ERD Visualization
- Luôn cập nhật sơ đồ thực thể mối quan hệ (ERD) khi thay đổi schema lớn.

## ✅ Verification
- Mọi thiết kế bảng mới phải được review về tính mở rộng và hiệu năng index.