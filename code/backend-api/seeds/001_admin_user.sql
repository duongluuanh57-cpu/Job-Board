-- Seed: default admin account (run after migrations 001 + 002)
-- Login: admin@nexustalent.com / Admin@123456 — đổi mật khẩu sau khi vào production.

INSERT INTO users (email, password_hash, name, phone, status, role, company_name)
SELECT
  'admin@nexustalent.com',
  '$2b$10$lTDqr4WO3pB1ss9Kt0FDZu/bqnWz00I9hi6Ots42dJ1dZM4iuH0hG',
  'Administrator',
  NULL,
  'active',
  'admin',
  NULL
WHERE NOT EXISTS (
  SELECT 1 FROM users u WHERE u.email = 'admin@nexustalent.com' AND u.deleted_at IS NULL LIMIT 1
);
