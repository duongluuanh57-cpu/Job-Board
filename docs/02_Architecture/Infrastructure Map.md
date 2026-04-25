# 🏗️ Infrastructure Map

#architecture #infrastructure #devops #cloud #environments

> **Purpose:** Mô tả hạ tầng vật lý và logic của hệ thống Acme.

---

## 🌐 Environments

| Môi trường | Host | Mục đích | Chiến lược Deploy |
|:---|:---|:---|:---|
| **Development** | `localhost` | Phát triển tính năng mới. | Chạy thủ công / Docker Compose. |
| **Staging** | `stg.acme.com` | Kiểm thử tích hợp (QA). | Tự động khi merge vào branch `develop`. |
| **Production** | `acme.com` | Phục vụ người dùng cuối. | Tự động khi merge vào branch `main`. |

---

## 🏗️ Architecture Stack

### 1. Frontend Layer
- **Platform**: Vercel (Edge Network).
- **Domain Management**: Cloudflare (DNS + Proxy + WAF).
- **Caching**: Vercel Edge Cache + Next.js ISR.

### 2. API Layer (Backend)
- **Runtime**: Node.js 22 (LTS) - Dockerized.
- **Orchestration**: Docker Compose (Current) -> Kubernetes (Roadmap).
- **Clustering**: Multi-worker (Clustering module) tận dụng đa nhân CPU.

### 3. Data Layer
- **Primary DB**: MySQL 8.0 (Master-Slave Replication).
- **Cache Store**: Redis 7.2 (Distributed L2 Cache).
- **File Storage**: AWS S3 / Cloudinary (Cho ảnh và CV).

---

## 🛡️ Network & Security
- **SSL/TLS**: Toàn bộ traffic phải qua HTTPS (Let's Encrypt).
- **IP Blocking**: Cấp độ Database (Backend) + WAF (Cloudflare).
- **Secrets Management**: Sử dụng `.env` (Local) và Environment Variables (Vercel/Cloud Secret Manager).

---

## 📈 Monitoring
- **Error Tracking**: Sentry (Frontend & Backend).
- **Metrics**: Prometheus + Grafana (Roadmap).
- **Logs**: Docker Logs + Sentry Crons.
