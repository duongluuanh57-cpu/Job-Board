# Skill: Docker & Containerization

> **Source:** Docker Containerization Plan

## 🐳 Container Patterns

### 1. Multi-stage Builds
- Sử dụng **Multi-stage Build** để giảm kích thước image (Build stage -> Production stage).
- Base image: Ưu tiên `node:20-alpine` để nhẹ và bảo mật.

### 2. Environment Management
- Không bao giờ hardcode secrets vào Dockerfile. Sử dụng `.env` hoặc Docker Secrets.
- Sử dụng `ARG` cho build-time và `ENV` cho run-time.

### 3. Networking & Persistence
- Sử dụng **Named Volumes** cho dữ liệu cần bền vững (Database, Logs).
- Định nghĩa mạng nội bộ trong `docker-compose.yml` để các container liên lạc an toàn.

## ✅ Health Checks
Triển khai `HEALTHCHECK` trong Dockerfile để tự động khởi động lại container nếu app bị treo.
```dockerfile
HEALTHCHECK --interval=30s --timeout=3s \
  CMD curl -f http://localhost:3000/health || exit 1
```