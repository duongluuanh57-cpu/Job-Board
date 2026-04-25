# Backend API Reference

#backend #api #reference

> **Base URL:** `http://localhost:4000/api/v1`

## Overview

Complete API reference for the Backend API with authentication, Jobs management, and user management endpoints.

## Related Documents
- [[Backend Architecture]]
- [[Security Guide]]
- [[Database Schema]]
- [[Monitoring and Metrics]]
- [[Setup Guide]]

---

## Authentication

Most endpoints require JWT Bearer token authentication:

```http
Authorization: Bearer <your_jwt_token>
```

**Token Management:**
- **Access Token**: 7 days (for API requests)
- **Refresh Token**: 30 days (for token renewal)
- **Token Rotation**: New refresh token on each refresh

See [[Security Guide#JWT Authentication]] for detailed implementation.

---

## Response Format

### Success Response
```json
{
  "data": {
    "id": 1,
    "email": "user@example.com",
    "name": "John Doe"
  }
}
```

### Error Response
```json
{
  "error": {
    "code": "validation_error",
    "message": "Validation failed",
    "details": [
      {
        "field": "email",
        "message": "Invalid email format",
        "code": "invalid_string"
      }
    ]
  }
}
```

### Collection Response (Cursor Pagination)
```json
{
  "data": [...],
  "meta": {
    "has_next": true,
    "next_cursor": "eyJ2IjoxMH0"
  }
}
```

---

## Status Codes

| Code | Meaning | Usage |
|------|---------|-------|
| 200 | OK | Successful GET, PATCH |
| 201 | Created | Successful POST |
| 204 | No Content | Successful DELETE |
| 400 | Bad Request | Malformed request |
| 401 | Unauthorized | Missing/invalid auth |
| 403 | Forbidden | Not allowed (IP blocked) |
| 404 | Not Found | Resource doesn't exist |
| 409 | Conflict | Duplicate entry |
| 422 | Unprocessable Entity | Validation error |
| 429 | Too Many Requests | Rate limit exceeded |
| 500 | Internal Server Error | Server error |

---

## 🏢 Jobs API (Public Endpoints)

### GET /jobs/published
Get all published jobs (no auth required)

**Query Parameters:**
- `limit` (optional): Number of jobs (default: 20, max: 100)

**Response:** `200 OK`
```json
{
  "data": [
    {
      "id": 1,
      "title": "Senior Frontend Developer",
      "slug": "senior-frontend-developer",
      "company": {
        "id": 1,
        "name": "TechViet Solutions",
        "logo_url": "https://example.com/logo.png"
      },
      "location": "Hà Nội",
      "salary_min": 1500,
      "salary_max": 2500,
      "work_type": "hybrid",
      "experience_level": "senior",
      "job_type": "full-time",
      "badge": "hot",
      "views_count": 150,
      "applications_count": 25,
      "created_at": "2025-01-15T10:30:00Z"
    }
  ]
}
```

### GET /jobs/trending
Get trending jobs based on views and applications

**Query Parameters:**
- `limit` (optional): Number of jobs (default: 10, max: 50)

### GET /jobs/badge/:badge
Get jobs by badge (hot, new, urgent)

**Parameters:**
- `badge`: One of "hot", "new", "urgent"

### GET /jobs/slug/:slug
Get job by slug (increments view count)

**Parameters:**
- `slug`: Job slug (URL-friendly identifier)

### GET /jobs/:id
Get job by ID (increments view count)

### GET /jobs
List jobs with advanced filtering (protected - requires authentication)

**Query Parameters:**
- `cursor` (optional): Pagination cursor for next page
- `limit` (optional): Number of jobs per page (default: 20, max: 100)
- `status` (optional): Filter by status (`draft`, `published`, `closed`, `expired`)
- `location` (optional): Filter by location (e.g., "Hà Nội", "Hồ Chí Minh")
- `work_type` (optional): Filter by work type (`onsite`, `remote`, `hybrid`)
- `experience_level` (optional): Filter by experience (`fresher`, `junior`, `middle`, `senior`, `all`)
- `job_type` (optional): Filter by job type (`full-time`, `part-time`, `contract`, `internship`)
- `badge` (optional): Filter by badge (`hot`, `new`, `urgent`)
- `company_id` (optional): Filter by company ID
- `search` (optional): Search in title and description (full-text search)

**Response:** `200 OK`
```json
{
  "data": [...],
  "meta": {
    "has_next": true,
    "has_prev": false,
    "next_cursor": "eyJ2IjoxMH0",
    "prev_cursor": null
  }
}
```

**Example:**
```bash
# Search for remote senior developer jobs in Hanoi
curl "http://localhost:4000/api/v1/jobs?search=developer&location=Hà Nội&work_type=remote&experience_level=senior&limit=10" \
  -H "Authorization: Bearer <token>"
```

---

## 🏢 Jobs API (Protected Endpoints)

> **Authentication Required:** All endpoints below require JWT token

### POST /jobs
Create new job

**Request Body:**
```json
{
  "company_id": 1,
  "title": "Senior Backend Developer",
  "slug": "senior-backend-developer",
  "description": "We are looking for...",
  "location": "Hồ Chí Minh",
  "salary_min": 2000,
  "salary_max": 3500,
  "work_type": "remote",
  "experience_level": "senior",
  "job_type": "full-time",
  "status": "published",
  "badge": "new"
}
```

### PATCH /jobs/:id
Update job

### PATCH /jobs/:id/status
Update job status only

### DELETE /jobs/:id
Soft delete job

### POST /jobs/:id/apply
Apply to job (increments application count)

---

## 👤 User Management API

### POST /users/register
Register new user (public)

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "SecurePass123!",
  "name": "John Doe",
  "phone": "0912345678",
  "role": "user"
}
```

> **Role = `employer`** — bắt buộc có thêm `companyName`:
```json
{
  "email": "employer@company.com",
  "password": "SecurePass123!",
  "name": "Nguyen Van A",
  "role": "employer",
  "companyName": "TechViet Solutions"
}
```

**Roles có thể đăng ký:** `user` (mặc định), `employer`\
**Admin/Subadmin:** Chỉ tạo được qua database, không qua API

**Response:** `201 Created`

### POST /users/login
Login user (public)

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "SecurePass123!"
}
```

**Response:** `200 OK`
```json
{
  "data": {
    "user": {
      "id": 1,
      "email": "user@example.com",
      "name": "John Doe",
      "role": "user"
    },
    "token": "eyJhbGciOiJIUzI1NiIs...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIs..."
  }
}
```

### POST /users/refresh
Refresh access token

**Request Body:**
```json
{
  "refreshToken": "eyJhbGciOiJIUzI1NiIs..."
}
```

### POST /users/logout
Logout user (revoke refresh token)

### GET /users
List users with pagination (protected)

### GET /users/:id
Get user by ID (protected)

### PATCH /users/:id
Update user (protected)

### DELETE /users/:id
Soft delete user (protected)

---

## 🛡️ Admin API

> **Admin Role Required:** These endpoints require admin or subadmin role

### GET /admin/blocked-ips
List blocked IP addresses

### POST /admin/block-ip
Block IP address

**Request Body:**
```json
{
  "ip": "192.168.1.100",
  "permanent": true,
  "reason": "Brute force attack"
}
```

Hoặc block tạm thời (theo milliseconds):
```json
{
  "ip": "192.168.1.100",
  "permanent": false,
  "duration": 3600000,
  "reason": "Suspicious activity"
}
```

**Fields:**
- `ip` *(required)*: IP address hợp lệ
- `permanent` *(default: false)*: Block vĩnh viễn
- `duration` *(optional, ms, tối thiểu 60000)*: Thời gian block tạm (nếu `permanent: false`)
- `reason` *(optional)*: Lý do block

**Response:** `201 Created`
```json
{
  "data": {
    "ip": "192.168.1.100",
    "blocked": true,
    "permanent": false,
    "reason": "Suspicious activity",
    "expiresIn": 3600000
  }
}
```

### POST /admin/unblock-ip
Unblock IP address

**Request Body:**
```json
{ "ip": "192.168.1.100" }
```

---

## 💡 System Endpoints

> Không cần auth — dùng để monitor và health check

### GET /health
Kiểm tra server có chạy không

**Response:** `200 OK`
```json
{ "status": "ok", "timestamp": "2025-01-20T08:00:00.000Z" }
```

### GET /health/db
Kiểm tra kết nối MySQL database

**Response:** `200 OK`
```json
{
  "status": "ok",
  "database": "connected",
  "timestamp": "2025-01-20T08:00:00.000Z"
}
```

Nếu DB mất kết nối, `database` = `"disconnected"`.

### GET /metrics
Prometheus metrics endpoint — dùng để monitoring

**Response:** `200 OK` (Content-Type: `text/plain`)
```
http_requests_total{method="GET",route="/api/v1/jobs/published",status_code="200"} 42
http_request_duration_seconds_sum{...} 0.123
errors_total{type="client_error",route="/api/v1/jobs"} 3
...
```

Xem chi tiết tại [[Monitoring and Metrics]].

## 📊 Usage Examples

### Jobs API Examples
```bash
# Get published jobs (✅ TESTED - Returns 18 jobs)
# Cached for 5 minutes (Cache-Control: public, max-age=300)
curl http://localhost:4000/api/v1/jobs/published

# Get published jobs with limit
curl http://localhost:4000/api/v1/jobs/published?limit=50

# Search jobs with filters (requires auth)
curl "http://localhost:4000/api/v1/jobs?search=developer&status=published&location=Hà Nội&limit=10" \
  -H "Authorization: Bearer <token>"

# Advanced search with multiple filters
curl "http://localhost:4000/api/v1/jobs?search=backend&work_type=remote&experience_level=senior&job_type=full-time&salary_min=2000" \
  -H "Authorization: Bearer <token>"

# Get trending jobs (cached for 5 minutes)
curl http://localhost:4000/api/v1/jobs/trending?limit=10

# Get hot jobs
curl http://localhost:4000/api/v1/jobs/badge/hot

# Get new jobs
curl http://localhost:4000/api/v1/jobs/badge/new?limit=20

# Get job by slug (increments view count)
curl http://localhost:4000/api/v1/jobs/slug/senior-frontend-developer

# Get job by ID (increments view count)
curl http://localhost:4000/api/v1/jobs/123

# Create job (with auth)
curl -X POST http://localhost:4000/api/v1/jobs \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "company_id": 1,
    "title": "Senior Backend Developer",
    "slug": "senior-backend-developer",
    "description": "We are looking for an experienced backend developer...",
    "location": "Hà Nội",
    "salary_min": 2000,
    "salary_max": 3500,
    "work_type": "hybrid",
    "experience_level": "senior",
    "job_type": "full-time",
    "status": "published",
    "badge": "hot"
  }'

# Update job status
curl -X PATCH http://localhost:4000/api/v1/jobs/123/status \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"status": "closed"}'

# Apply to job (increments application count)
curl -X POST http://localhost:4000/api/v1/jobs/123/apply \
  -H "Authorization: Bearer <token>"
```

### Authentication Flow
```bash
# 1. Register
curl -X POST http://localhost:4000/api/v1/users/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@test.com",
    "password": "password123",
    "name": "Test User",
    "role": "user"
  }'

# 2. Login
curl -X POST http://localhost:4000/api/v1/users/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@test.com",
    "password": "password123"
  }'

# 3. Use token
curl http://localhost:4000/api/v1/users \
  -H "Authorization: Bearer <token>"

# 4. Refresh token
curl -X POST http://localhost:4000/api/v1/users/refresh \
  -H "Content-Type: application/json" \
  -d '{"refreshToken": "<refresh_token>"}'
```

---

## 🔍 Search API

### POST /search

Search for jobs using full-text search with advanced filtering.

**Authentication:** Optional (better results when authenticated)

**Query Parameters:**
- `q` (string, optional): Search query
- `location` (string, optional): Location filter
- `work_type` (enum, optional): `onsite`, `remote`, `hybrid`
- `job_type` (enum, optional): `full-time`, `part-time`, `contract`, `internship`
- `experience_level` (enum, optional): `fresher`, `junior`, `middle`, `senior`, `all`
- `salary_min` (number, optional): Minimum salary
- `salary_max` (number, optional): Maximum salary
- `company_id` (number, optional): Filter by company
- `page` (number, default: 1): Page number
- `limit` (number, default: 20, max: 100): Results per page

**Response:**
```json
{
  "data": [
    {
      "id": 1,
      "title": "Senior Node.js Developer",
      "slug": "senior-nodejs-developer",
      "description": "We are looking for...",
      "company_id": 5,
      "company_name": "Tech Corp",
      "location": "Ho Chi Minh City",
      "work_type": "remote",
      "job_type": "full-time",
      "salary_min": 20000000,
      "salary_max": 30000000,
      "salary_currency": "VND",
      "experience_level": "senior",
      "status": "published",
      "badge": "hot",
      "views_count": 1250,
      "applications_count": 45,
      "published_at": "2026-04-15T10:00:00Z",
      "relevance_score": 8.5
    }
  ],
  "meta": {
    "total": 150,
    "page": 1,
    "limit": 20,
    "total_pages": 8
  }
}
```

**Example:**
```bash
curl -X POST "http://localhost:4000/api/v1/search?q=nodejs&location=Hanoi&work_type=remote&salary_min=15000000"
```

### GET /search/suggestions

Get search suggestions (autocomplete).

**Authentication:** None

**Query Parameters:**
- `q` (string, required, min: 2): Search query
- `limit` (number, default: 10, max: 50): Number of suggestions

**Response:**
```json
{
  "data": [
    "Node.js Developer",
    "Node.js Backend Engineer",
    "Node.js Full Stack Developer"
  ]
}
```

### GET /search/popular

Get popular search queries.

**Authentication:** None

**Query Parameters:**
- `limit` (number, default: 10): Number of results

**Response:**
```json
{
  "data": [
    {
      "search_query": "nodejs developer",
      "search_count": 1250,
      "click_count": 890,
      "last_searched_at": "2026-04-22T14:30:00Z"
    }
  ]
}
```

### GET /search/trending

Get trending searches (last 7 days).

**Authentication:** None

**Query Parameters:**
- `limit` (number, default: 10): Number of results

**Response:** Same as `/search/popular`

### POST /search/click

Record search result click (for analytics).

**Authentication:** None

**Body:**
```json
{
  "search_id": 12345,
  "job_id": 67
}
```

**Response:**
```json
{
  "data": {
    "success": true
  }
}
```

### GET /search/history

Get user search history.

**Authentication:** Required

**Query Parameters:**
- `limit` (number, default: 20): Number of results

**Response:**
```json
{
  "data": [
    {
      "id": 1,
      "user_id": 123,
      "search_query": "nodejs developer",
      "search_type": "advanced",
      "filters": {
        "location": "Hanoi",
        "work_type": "remote"
      },
      "results_count": 45,
      "clicked_job_id": 67,
      "created_at": "2026-04-22T10:00:00Z"
    }
  ]
}
```

---

## 📊 Analytics API

### POST /analytics/track/view

Track job view (public endpoint for analytics).

**Authentication:** Optional

**Headers:**
- `X-Session-ID` (string, optional): Session identifier

**Body:**
```json
{
  "job_id": 123,
  "session_id": "abc123",
  "referrer": "https://google.com",
  "view_duration": 45
}
```

**Response:**
```json
{
  "data": {
    "success": true
  }
}
```

### POST /analytics/track/activity

Track user activity.

**Authentication:** Required

**Body:**
```json
{
  "activity_type": "apply",
  "entity_type": "job",
  "entity_id": 456,
  "metadata": {
    "source": "search"
  }
}
```

**Activity Types:**
- `search` - User performed a search
- `view` - User viewed an entity
- `apply` - User applied to a job
- `save` - User saved a job
- `share` - User shared a job
- `login` - User logged in
- `profile_update` - User updated profile

**Response:**
```json
{
  "data": {
    "success": true
  }
}
```

### GET /analytics/jobs/:id

Get job analytics summary.

**Authentication:** Required (Employer/Admin only)

**Query Parameters:**
- `days` (number, default: 30, max: 365): Time period

**Response:**
```json
{
  "data": {
    "total_views": 1250,
    "unique_views": 890,
    "total_applications": 45,
    "conversion_rate": 3.6,
    "avg_view_duration": 67,
    "top_referrers": [
      {
        "referrer": "google.com",
        "count": 450
      },
      {
        "referrer": "Direct",
        "count": 300
      }
    ],
    "views_by_date": [
      {
        "date": "2026-04-01",
        "views": 42
      },
      {
        "date": "2026-04-02",
        "views": 38
      }
    ]
  }
}
```

### GET /analytics/jobs/:id/performance

Get job performance metrics over time.

**Authentication:** Required (Employer/Admin only)

**Query Parameters:**
- `start_date` (string, optional): Start date (YYYY-MM-DD)
- `end_date` (string, optional): End date (YYYY-MM-DD)

**Response:**
```json
{
  "data": [
    {
      "job_id": 123,
      "date": "2026-04-22",
      "views_total": 42,
      "views_unique": 35,
      "views_anonymous": 20,
      "views_authenticated": 15,
      "avg_view_duration": 67.5,
      "applications_count": 3,
      "saves_count": 8,
      "shares_count": 2,
      "view_to_apply_rate": 7.14,
      "source_search": 25,
      "source_direct": 10,
      "source_referral": 5,
      "source_social": 2
    }
  ]
}
```

### GET /analytics/users/:id/activity

Get user activity history.

**Authentication:** Required (Own activity or Admin)

**Query Parameters:**
- `activity_type` (string, optional): Filter by activity type
- `limit` (number, default: 50): Number of results

**Response:**
```json
{
  "data": [
    {
      "id": 1,
      "user_id": 123,
      "activity_type": "apply",
      "entity_type": "job",
      "entity_id": 456,
      "metadata": {
        "source": "search"
      },
      "created_at": "2026-04-22T10:00:00Z"
    }
  ]
}
```

### GET /analytics/top-jobs

Get top performing jobs.

**Authentication:** Required (Employer/Admin only)

**Query Parameters:**
- `metric` (enum, default: `views`): `views`, `applications`, `conversion`
- `days` (number, default: 30, max: 365): Time period
- `limit` (number, default: 10, max: 100): Number of results

**Response:**
```json
{
  "data": [
    {
      "job_id": 123,
      "title": "Senior Node.js Developer",
      "value": 1250
    },
    {
      "job_id": 456,
      "title": "React Frontend Engineer",
      "value": 980
    }
  ]
}
```

### GET /analytics/platform

Get platform-wide analytics.

**Authentication:** Required (Admin only)

**Query Parameters:**
- `days` (number, default: 30): Time period

**Response:**
```json
{
  "data": {
    "total_jobs": 1250,
    "total_views": 45000,
    "total_applications": 1800,
    "total_users": 3500,
    "avg_conversion_rate": 4.0,
    "active_jobs": 890
  }
}
```

---

## 🔔 Notifications API

### GET /notifications

Get user notifications.

**Authentication:** Required

**Query Parameters:**
- `type` (enum, optional): `job_alert`, `application_status`, `message`, `system`
- `read` (boolean, optional): Filter by read status
- `limit` (number, default: 20): Number of results

**Response:**
```json
{
  "data": [
    {
      "id": 1,
      "user_id": 123,
      "type": "job_alert",
      "title": "New job matching your preferences",
      "message": "A new Senior Node.js Developer position has been posted",
      "data": {
        "job_id": 456,
        "job_title": "Senior Node.js Developer"
      },
      "read": false,
      "created_at": "2026-04-22T10:00:00Z"
    }
  ]
}
```

### GET /notifications/unread-count

Get unread notification count.

**Authentication:** Required

**Response:**
```json
{
  "data": {
    "count": 5
  }
}
```

### GET /notifications/:id

Get specific notification.

**Authentication:** Required

**Response:**
```json
{
  "data": {
    "id": 1,
    "user_id": 123,
    "type": "job_alert",
    "title": "New job matching your preferences",
    "message": "A new Senior Node.js Developer position has been posted",
    "data": {
      "job_id": 456,
      "job_title": "Senior Node.js Developer"
    },
    "read": false,
    "created_at": "2026-04-22T10:00:00Z"
  }
}
```

### POST /notifications

Create notification (Admin only).

**Authentication:** Required (Admin only)

**Body:**
```json
{
  "user_id": 123,
  "type": "system",
  "title": "System Maintenance",
  "message": "The system will be under maintenance on...",
  "data": {
    "maintenance_date": "2026-04-25"
  }
}
```

**Response:**
```json
{
  "data": {
    "id": 1,
    "user_id": 123,
    "type": "system",
    "title": "System Maintenance",
    "message": "The system will be under maintenance on...",
    "read": false,
    "created_at": "2026-04-22T10:00:00Z"
  }
}
```

### PATCH /notifications/:id/read

Mark notification as read.

**Authentication:** Required

**Response:**
```json
{
  "data": {
    "success": true
  }
}
```

### PATCH /notifications/read-all

Mark all notifications as read.

**Authentication:** Required

**Response:**
```json
{
  "data": {
    "success": true,
    "count": 5
  }
}
```

### DELETE /notifications/:id

Delete notification.

**Authentication:** Required

**Response:** 204 No Content

---

## 🌐 WebSocket API

### Connection

Connect to WebSocket for real-time notifications.

**URL:** `ws://localhost:4000/ws?token=<jwt_token>`

**Authentication:** JWT token in query parameter

**Example:**
```javascript
const ws = new WebSocket('ws://localhost:4000/ws?token=YOUR_JWT_TOKEN');

ws.onopen = () => {
  console.log('Connected to WebSocket');
};

ws.onmessage = (event) => {
  const message = JSON.parse(event.data);
  console.log('Received:', message);
};

ws.onerror = (error) => {
  console.error('WebSocket error:', error);
};

ws.onclose = () => {
  console.log('Disconnected from WebSocket');
};
```

### Message Types

**1. Notification (Server → Client)**
```json
{
  "type": "notification",
  "data": {
    "id": 1,
    "type": "job_alert",
    "title": "New job matching your preferences",
    "message": "A new Senior Node.js Developer position has been posted",
    "data": {
      "job_id": 456
    },
    "created_at": "2026-04-22T10:00:00Z"
  }
}
```

**2. Notification Read (Server → Client)**
```json
{
  "type": "notification_read",
  "data": {
    "notification_id": 1
  }
}
```

**3. Notification Delete (Server → Client)**
```json
{
  "type": "notification_delete",
  "data": {
    "notification_id": 1
  }
}
```

**4. Ping/Pong (Heartbeat)**
```json
// Client → Server
{
  "type": "ping"
}

// Server → Client
{
  "type": "pong"
}
```

**5. System Message (Server → Client)**
```json
{
  "type": "system",
  "data": {
    "message": "System maintenance in 10 minutes"
  }
}
```

**6. Error (Server → Client)**
```json
{
  "type": "error",
  "data": {
    "message": "Authentication failed"
  }
}
```

---

## 🚪 Gateway API

Management endpoints for microservices architecture.

### GET /gateway/services

List all registered services.

**Authentication:** None

**Response:**
```json
{
  "data": [
    {
      "name": "auth-service",
      "version": "1.0.0",
      "status": "healthy",
      "lastHealthCheck": "2026-04-22T14:00:00Z",
      "metadata": {
        "description": "Authentication service",
        "endpoints": ["/users", "/admin"]
      }
    },
    {
      "name": "jobs-service",
      "version": "1.0.0",
      "status": "healthy",
      "lastHealthCheck": "2026-04-22T14:00:00Z",
      "metadata": {
        "description": "Job postings service",
        "endpoints": ["/jobs"]
      }
    }
  ],
  "meta": {
    "total": 4,
    "healthy": 4
  }
}
```

### GET /gateway/services/:name

Get specific service info.

**Authentication:** None

**Response:**
```json
{
  "data": {
    "name": "auth-service",
    "version": "1.0.0",
    "status": "healthy",
    "lastHealthCheck": "2026-04-22T14:00:00Z",
    "metadata": {
      "description": "Authentication service",
      "endpoints": ["/users", "/admin"]
    }
  }
}
```

### GET /gateway/health

Overall gateway health.

**Authentication:** None

**Response:**
```json
{
  "status": "healthy",
  "services": {
    "total": 4,
    "healthy": 4,
    "unhealthy": 0,
    "starting": 0,
    "stopping": 0
  },
  "timestamp": "2026-04-22T14:00:00Z"
}
```

### GET /gateway/circuit-breakers

Get circuit breaker status for all services.

**Authentication:** None

**Response:**
```json
{
  "data": {
    "auth-service": {
      "state": "CLOSED",
      "failureCount": 0,
      "successCount": 0,
      "nextAttempt": null
    },
    "jobs-service": {
      "state": "OPEN",
      "failureCount": 5,
      "successCount": 0,
      "nextAttempt": "2026-04-22T14:01:00Z"
    }
  },
  "meta": {
    "total": 4,
    "open": 1,
    "half_open": 0,
    "closed": 3
  }
}
```

### POST /gateway/circuit-breakers/:service/reset

Reset circuit breaker for a service.

**Authentication:** None

**Response:**
```json
{
  "data": {
    "service": "jobs-service",
    "message": "Circuit breaker reset successfully"
  }
}
```

### POST /gateway/circuit-breakers/reset-all

Reset all circuit breakers.

**Authentication:** None

**Response:**
```json
{
  "data": {
    "message": "All circuit breakers reset successfully"
  }
}
```

### GET /gateway/stats

Gateway statistics.

**Authentication:** None

**Response:**
```json
{
  "data": {
    "services": {
      "total": 4,
      "healthy": 4,
      "unhealthy": 0,
      "starting": 0,
      "stopping": 0
    },
    "circuit_breakers": {
      "total": 4,
      "by_state": {
        "open": 0,
        "half_open": 0,
        "closed": 4
      }
    },
    "timestamp": "2026-04-22T14:00:00Z"
  }
}
```

---

## 📋 API Summary

### Total Endpoints: 60+

**By Category:**
- **Jobs API:** 22 endpoints
- **User Management:** 8 endpoints
- **Admin API:** 3 endpoints
- **Search API:** 7 endpoints
- **Analytics API:** 9 endpoints
- **Notifications API:** 7 endpoints
- **Gateway API:** 7 endpoints
- **System/Health:** 3 endpoints

**By Authentication:**
- **Public:** 15 endpoints
- **Authenticated:** 35 endpoints
- **Admin Only:** 10 endpoints

**By Method:**
- **GET:** 40 endpoints
- **POST:** 15 endpoints
- **PATCH:** 3 endpoints
- **DELETE:** 2 endpoints

---

## 🔗 Related Documentation

- [[Backend Architecture]] - System design and patterns
- [[Security Guide]] - Authentication, authorization, security features
- [[Database Schema]] - Database design and relationships
- [[Monitoring and Metrics]] - Prometheus metrics, alerts, observability
- [[Setup Guide]] - Development environment setup
- [[WebSocket Guide]] - Real-time notifications implementation
- [[Redis Caching Guide]] - Caching strategies and configuration
- [[Search and Analytics Guide]] - Full-text search and analytics
- [[Microservices Architecture Guide]] - Service patterns and migration

---

*Tags: #backend #api #reference #jobs #authentication #rest #websocket #search #analytics #microservices*  
*Last updated: 2026-04-22*