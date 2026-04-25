# 📖 Project Glossary

#glossary #definitions #terms #dictionary

> [!ABSTRACT] Tổng quan
> Định nghĩa các thuật ngữ, từ viết tắt và khái niệm đặc thù được sử dụng xuyên suốt dự án.

---

## 🔤 Thuật ngữ Kỹ thuật

| Thuật ngữ | Định nghĩa |
|:---|:---|
| **Slug** | Chuỗi ký tự định danh duy nhất cho Job, dùng trên URL (VD: `senior-node-js-developer`). |
| **Soft Delete** | Không xóa bản ghi khỏi DB mà chỉ đánh dấu bằng cột `deleted_at`. |
| **JWT Rotation** | Cơ chế tự động làm mới Access Token bằng Refresh Token để tăng bảo mật. |
| **Cursor Pagination** | Phân trang dựa trên giá trị của bản ghi cuối cùng (thay vì Offset), hiệu quả với tập dữ liệu lớn. |
| **Envelope** | Cấu trúc response đồng nhất: `{ data: ..., meta: ..., error: ... }`. |
| **Seed** | Quá trình nạp dữ liệu mẫu ban đầu vào Database để phát triển và test. |
| **L1/L2 Cache** | Hệ thống cache 2 lớp: In-memory (L1) và Redis (L2) để tối ưu hiệu năng và độ tin cậy. |
| **Circuit Breaker** | Mẫu thiết kế ngăn chặn hệ thống gọi vào một service đang bị lỗi, giúp hệ thống không bị sập dây chuyền. |
| **WebSocket Heartbeat** | Cơ chế gửi gói tin nhỏ (Ping/Pong) định kỳ để duy trì và kiểm tra trạng thái kết nối WebSocket. |
| **Service Registry** | Thành phần quản lý danh sách và trạng thái sức khỏe của các service trong hệ thống. |
| **Cache Stampede** | Hiện tượng nhiều request cùng lúc truy cập Database khi cache hết hạn, gây quá tải hệ thống. |
| **Single-Flight** | Kỹ thuật gộp nhiều request đồng thời vào cùng một key thành một thao tác duy nhất để bảo vệ Database. |
| **XFetch** | Thuật toán làm mới cache sớm dựa trên xác suất để đảm bảo cache luôn sẵn sàng và tránh quá tải cùng lúc. |

---

## 💼 Thuật ngữ Nghiệp vụ

| Thuật ngữ | Định nghĩa |
|:---|:---|
| **Candidate** | Người tìm việc (User thông thường). |
| **Employer** | Nhà tuyển dụng, công ty đăng tin. |
| **Job Board** | Bảng tin hiển thị danh sách các công việc. |
| **Urgent Job** | Công việc cần tuyển gấp, thường được Employer trả phí để ưu tiên hiển thị. |
| **Trending** | Xu hướng, các công việc đang nhận được nhiều sự quan tâm nhất. |
| **Application** | Một hồ sơ ứng tuyển của Candidate gửi tới một Job cụ thể. |

---

## 🛡️ Thuật ngữ Bảo mật

| Thuật ngữ | Định nghĩa |
|:---|:---|
| **RBAC** | Role-Based Access Control - Phân quyền dựa trên vai trò người dùng. |
| **Rate Limiting** | Giới hạn số lượng request từ một IP trong một khoảng thời gian. |
| **Brute Force** | Kiểu tấn công thử tất cả các tổ hợp mật khẩu. |
| **SQL Injection** | Lỗ hổng cho phép kẻ tấn công chèn lệnh SQL vào form đầu vào. |

---

*Last updated: 2026-04-23*
