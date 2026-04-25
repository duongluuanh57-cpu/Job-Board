-- ============================================================================
-- Migration: 007_create_skills_table
-- Description: Create skills table for job requirements
-- Author: System
-- Date: 2024-01-20
-- ============================================================================

-- SKILLS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS skills (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE COMMENT 'Skill name (e.g., AutoCAD, Revit)',
  slug VARCHAR(100) UNIQUE NOT NULL COMMENT 'URL-friendly slug',
  category VARCHAR(50) COMMENT 'Skill category: technical, soft, language',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_slug (slug),
  INDEX idx_category (category)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
COMMENT='Skills table - technical and soft skills';

-- ============================================================================
-- Seed Data - Common Architecture/Construction Skills
-- ============================================================================
INSERT INTO skills (name, slug, category) VALUES
-- Design Software
('AutoCAD', 'autocad', 'technical'),
('Revit', 'revit', 'technical'),
('SketchUp', 'sketchup', 'technical'),
('3ds Max', '3ds-max', 'technical'),
('V-Ray', 'v-ray', 'technical'),
('Rhino', 'rhino', 'technical'),
('Grasshopper', 'grasshopper', 'technical'),
('Lumion', 'lumion', 'technical'),
('Photoshop', 'photoshop', 'technical'),
('Illustrator', 'illustrator', 'technical'),

-- BIM & Collaboration
('BIM 360', 'bim-360', 'technical'),
('Navisworks', 'navisworks', 'technical'),
('Dynamo', 'dynamo', 'technical'),

-- Analysis & Engineering
('SAP2000', 'sap2000', 'technical'),
('ETABS', 'etabs', 'technical'),
('GIS', 'gis', 'technical'),

-- Project Management
('Project Management', 'project-management', 'soft'),
('Construction Management', 'construction-management', 'technical'),
('LEED AP', 'leed-ap', 'technical'),
('BREEAM', 'breeam', 'technical'),

-- Programming
('Python', 'python', 'technical'),
('JavaScript', 'javascript', 'technical'),

-- Soft Skills
('Communication', 'communication', 'soft'),
('Teamwork', 'teamwork', 'soft'),
('Problem Solving', 'problem-solving', 'soft'),
('Time Management', 'time-management', 'soft'),

-- Languages
('English', 'english', 'language'),
('Vietnamese', 'vietnamese', 'language');

-- ============================================================================
-- Rollback SQL (for reference)
-- ============================================================================
-- DROP TABLE IF EXISTS skills;
