-- Migration: Create notifications table
-- Description: Store user notifications for real-time delivery
-- Author: System
-- Date: 2026-04-23

DROP TABLE IF EXISTS notifications;

CREATE TABLE notifications (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  type ENUM('job_alert', 'application_status', 'message', 'system') NOT NULL,
  title VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  data JSON DEFAULT NULL COMMENT 'Additional notification data',
  is_read BOOLEAN DEFAULT FALSE,
  read_at TIMESTAMP NULL DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  INDEX idx_user_id (user_id),
  INDEX idx_user_read (user_id, is_read),
  INDEX idx_created_at (created_at),
  INDEX idx_type (type),
  
  CONSTRAINT fk_notifications_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Add indexes for performance
CREATE INDEX idx_user_unread ON notifications(user_id, is_read, created_at);

-- Record this migration
INSERT INTO schema_versions (version, description) 
VALUES ('013', 'Create notifications table for real-time delivery');
