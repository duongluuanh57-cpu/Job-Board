-- Migration: 002_add_users_role_company
-- Description: Account role and employer company name

ALTER TABLE users
  ADD COLUMN role VARCHAR(20) NOT NULL DEFAULT 'user' COMMENT 'user | employer (admin/subadmin reserved)',
  ADD COLUMN company_name VARCHAR(255) NULL;

INSERT INTO schema_versions (version, description)
VALUES ('002', 'Add users.role and company_name');
