-- ============================================================================
-- Migration: 006_create_categories_table
-- Description: Create categories table for job industries/sectors
-- Author: System
-- Date: 2024-01-20
-- ============================================================================

-- CATEGORIES TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS categories (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL COMMENT 'Category name (e.g., Kiến trúc, Nội thất)',
  slug VARCHAR(100) UNIQUE NOT NULL COMMENT 'URL-friendly slug',
  parent_id INT UNSIGNED NULL COMMENT 'Parent category ID for subcategories',
  icon VARCHAR(50) COMMENT 'Material icon name',
  description TEXT COMMENT 'Category description',
  jobs_count INT DEFAULT 0 COMMENT 'Denormalized job count for performance',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_slug (slug),
  INDEX idx_parent_id (parent_id),
  
  FOREIGN KEY (parent_id) REFERENCES categories(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
COMMENT='Categories table - job industries and sectors';

-- ============================================================================
-- Seed Data - Common Architecture/Construction Categories
-- ============================================================================
INSERT INTO categories (name, slug, icon, description) VALUES
('Kiến trúc', 'kien-truc', 'architecture', 'Thiết kế kiến trúc, quy hoạch'),
('Nội thất', 'noi-that', 'chair', 'Thiết kế nội thất, trang trí'),
('Cảnh quan', 'canh-quan', 'park', 'Thiết kế cảnh quan, sân vườn'),
('Xây dựng', 'xay-dung', 'construction', 'Quản lý xây dựng, thi công'),
('BIM', 'bim', 'view_in_ar', 'BIM Coordinator, BIM Manager'),
('Quy hoạch', 'quy-hoach', 'map', 'Quy hoạch đô thị, vùng'),
('Kết cấu', 'ket-cau', 'foundation', 'Kỹ sư kết cấu, tính toán');

-- ============================================================================
-- Rollback SQL (for reference)
-- ============================================================================
-- DROP TABLE IF EXISTS categories;
