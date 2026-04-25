# 🧠 Data State Machine

> **Category:** Core Workflow (Bắt buộc)  
> **Purpose:** Quy trình quản lý trạng thái của dữ liệu (Jobs, Applications, v.v.)
> **Status:** Complete

---

## 📋 States Overview

Hệ thống quản lý trạng thái theo các quy tắc sau:

```yaml
states: [draft, published, closed, expired]

transitions:
  - from: draft
    to: [published, deleted]
  - from: published
    to: [closed, expired, deleted]
  - from: closed
    to: [deleted]

visibility_matrix:
  guest: [published]
  authenticated_user: [published, closed, expired]
  owner: [all_states]
  admin: [all_states]
```

---

## 🔄 Transition Logic

### 1. Draft to Published
- **Trigger**: User clicks "Publish" or Admin approves.
- **Action**: Set `status = 'published'`, `published_at = now()`.
- **Side Effects**: Send notifications to interested users.

### 2. Published to Closed
- **Trigger**: User clicks "Close" or Job reaches application limit.
- **Action**: Set `status = 'closed'`, `closed_at = now()`.

### 3. Published to Expired
- **Trigger**: Cron job checks expiration date.
- **Action**: Set `status = 'expired'`.

---

## 🛡️ Implementation Rules

- ✅ Luôn kiểm tra quyền (owner/admin) trước khi thay đổi trạng thái.
- ✅ Sử dụng transactions nếu thay đổi trạng thái kéo theo thay đổi ở bảng khác.
- ✅ Log mọi thay đổi trạng thái quan trọng.
- ✅ Validate transition hợp lệ (ví dụ: không thể đi từ `closed` ngược lại `draft`).

---

*Category: Core | Status: Complete | Required: For stateful entities*
