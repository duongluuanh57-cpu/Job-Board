# 🧠 Business Logic & Domain Rules

#business #logic #rules #jobs #domain

> [!ABSTRACT] Mục đích
> Tài liệu này định nghĩa các quy tắc nghiệp vụ cốt lõi của hệ thống Job Board, giúp AI Agent hiểu được "linh hồn" của ứng dụng đằng sau các dòng code.

---

## 💼 Đối tượng người dùng (User Personas)

| Vai trò | Quyền hạn chính | Mục tiêu |
|:---|:---|:---|
| **Guest** | Xem Jobs đã publish | Tìm kiếm thông tin sơ bộ |
| **User (Candidate)** | Ứng tuyển, Quản lý Profile | Tìm việc làm phù hợp |
| **Employer** | Đăng Job, Quản lý ứng viên | Tuyển dụng nhân sự |
| **Admin** | Toàn quyền, Chặn IP, Quản lý User | Vận hành và bảo mật hệ thống |

---

## 📑 Quy tắc quản lý Jobs

### 1. Trạng thái Job (Life Cycle)
- **Draft**: Chỉ Employer sở hữu mới thấy. Chưa hiển thị công khai.
- **Published**: Hiển thị cho tất cả người dùng. Có thể ứng tuyển.
- **Closed**: Hết hạn hoặc Employer đóng thủ công. Vẫn hiển thị nhưng không thể ứng tuyển.
- **Expired**: Tự động chuyển từ Published sang sau 30 ngày (mặc định).
- **Deleted**: Soft-delete (không bao giờ xóa cứng khỏi DB).

### 2. Hệ thống Badges (Nhãn hiệu)
- **NEW**: Tự động gắn cho Job trong 7 ngày đầu kể từ khi `published_at`.
- **HOT**: Gắn dựa trên số lượng View tăng đột biến (>100 views trong 24h) hoặc do Admin set thủ công.
- **URGENT**: Employer trả phí hoặc Admin gắn nhãn để ưu tiên hiển thị.

### 3. Công thức tính Trending Score
Điểm Trending được tính để sắp xếp các công việc lên đầu trang chủ:
`Score = (Views * 1) + (Applications * 5) + (Urgent_Bonus * 50) / (Hours_Since_Published + 2)^1.5`

### 4. Thông báo Real-time (WebSocket)
Hệ thống tự động gửi thông báo qua WebSocket khi:
- Job status thay đổi (Published -> Closed/Expired).
- Có ứng viên mới ứng tuyển vào Job của Employer.
- Admin thực hiện thông báo hệ thống (Broadcast).
- Tài khoản bị thay đổi quyền hạn hoặc bị chặn.
 
 ### 5. Quy tắc Nhất quán Dữ liệu (Consistency)
 - Hệ thống ưu tiên hiệu năng nhưng đảm bảo tính nhất quán: Cache sẽ bị xóa (Invalidate) ngay khi có lệnh Update/Delete thành công trong Database.
 - Dữ liệu quan trọng (User Profile, Job Details) luôn có cơ chế Fallback sang In-memory nếu Redis gặp sự cố.

---

## 🔒 Quy tắc Bảo mật & Phân quyền

### 1. Sở hữu tài nguyên (Ownership)
- Employer chỉ được sửa/xóa các Job do chính mình tạo ra.
- User chỉ được sửa/xóa hồ sơ cá nhân của mình.

### 2. Quy tắc chặn IP (IP Blocking)
- Bất kỳ IP nào có số lượng request lỗi (401, 403, 404) vượt quá 50 lần/phút sẽ bị đưa vào danh sách **Temporary Block** (30 phút).
- IP thực hiện tấn công Brute Force sẽ bị **Permanent Block** bởi Admin.

---

## 🔗 Liên kết tài liệu
- [[03_Backend/01_Architecture/API|API Reference]] - Chi tiết kỹ thuật các endpoint
- [[03_Backend/01_Architecture/Database|Database Schema]] - Cấu trúc bảng dữ liệu
- [[02_Architecture/ADR|Architecture Decisions]] - Các quyết định thiết kế quan trọng

*Last updated: 2026-04-23*
