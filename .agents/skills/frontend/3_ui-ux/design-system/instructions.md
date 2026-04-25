# Skill: Design System & Premium Motion

> **Source:** Frontend Development WorkFlow.md & Component Patterns and UI.md

## 💎 UI/UX Principles

### 1. Visual Excellence
- **Rich Aesthetics**: Sử dụng Gradient Mesh, Layered Transparency và Glassmorphism.
- **Typography**: Ưu tiên các font chữ hiện đại (Outfit, Montserrat) với độ tương phản cao.
- **Whitespace**: Thiết kế thoáng đãng, phân cấp thông tin rõ ràng.

### 2. Premium Animations
- **Framer Motion**: Dùng cho micro-animations (hover, entry, exit, layout transitions).
- **GSAP**: Dùng cho các hiệu ứng phức tạp như **ScrollTrigger** hoặc complex timelines.
- **Rule**: Animation phải mượt mà nhưng không được làm chậm trải nghiệm người dùng (giữ thời gian chuyển động < 300ms cho các tương tác nhỏ).

### 3. Atomic Design System
- **Atoms/Molecules**: Các components nhỏ nhất như Input, Button, Toast.
- **Organisms**: Các phần lớn hơn như JobCard, HeroSection.
- **Consistency**: Mọi component phải tuân thủ bảng màu và spacing đã định nghĩa trong Design System.

## ✅ Verification
- Kiểm tra tính Responsive trên Mobile, Tablet và Desktop.
- Đảm bảo hỗ trợ Dark Mode nếu yêu cầu.
- Tối ưu ảnh bằng `next/image` để đạt điểm LCP cao.