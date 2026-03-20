-- PJSP 网站 MySQL 8.0 初始化脚本
-- 在 RDS MySQL 的 pjsp_db 库中执行（阿里云 DMS 或 mysql 客户端）

USE pjsp_db;

-- 1. users 表（与后端 User 模型一致）
CREATE TABLE IF NOT EXISTS users (
  id CHAR(36) PRIMARY KEY,
  phone VARCHAR(20) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  display_name VARCHAR(100),
  user_level INT NOT NULL DEFAULT 1,
  session_id VARCHAR(255),
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME(6) DEFAULT CURRENT_TIMESTAMP(6),
  last_login_at DATETIME(6),
  INDEX idx_users_phone (phone)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. wiki_pages 表
CREATE TABLE IF NOT EXISTS wiki_pages (
  id INT AUTO_INCREMENT PRIMARY KEY,
  page_id VARCHAR(100) NOT NULL UNIQUE,
  page_url VARCHAR(500) NOT NULL,
  title VARCHAR(200) NOT NULL,
  subtitle VARCHAR(200),
  content TEXT,
  classification VARCHAR(50) NOT NULL DEFAULT 'PUBLIC',
  breadcrumbs JSON,
  required_level INT NOT NULL DEFAULT 1,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME(6) DEFAULT CURRENT_TIMESTAMP(6),
  updated_at DATETIME(6) DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  INDEX idx_wiki_pages_page_id (page_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. page_clues 表
CREATE TABLE IF NOT EXISTS page_clues (
  id CHAR(36) PRIMARY KEY,
  page_url VARCHAR(500) NOT NULL,
  clue_id VARCHAR(255) NOT NULL,
  clue_text TEXT,
  is_collectible TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME(6) DEFAULT CURRENT_TIMESTAMP(6),
  INDEX idx_page_clues_page_url (page_url),
  UNIQUE KEY uk_page_clues_url_clue (page_url, clue_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. collected_clues 表
CREATE TABLE IF NOT EXISTS collected_clues (
  id CHAR(36) PRIMARY KEY,
  session_id VARCHAR(255) NOT NULL,
  clue_id VARCHAR(255) NOT NULL,
  collected_at DATETIME(6) DEFAULT CURRENT_TIMESTAMP(6),
  UNIQUE KEY uk_collected_session_clue (session_id, clue_id),
  INDEX idx_collected_clues_session_id (session_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. 示例 Wiki 页面（可选）
INSERT INTO wiki_pages (page_id, page_url, title, subtitle, content, classification, required_level) VALUES
('space-history', '/wiki/space-history', '项目空间历史', '联合航天局发展历程', '## 概述\n项目空间（Project Space）相关历史记录。', 'CLASSIFIED', 2),
('technology', '/wiki/technology', '技术档案', '光谱仪核心技术与参数', '## 技术说明\n光谱仪技术档案内容。', 'SECRET', 3),
('personnel', '/wiki/personnel', '人员档案', '核心科研团队成员信息', '## 人员\n核心团队信息。', 'SECRET', 3),
('experiments', '/wiki/experiments', '实验记录', '颜色频谱实验数据与结果', '## 实验\n实验数据与结果。', 'TOP_SECRET', 4),
('classified', '/wiki/classified', '机密档案', '项目 SPACE 真实目标档案', '## 机密\n机密档案内容。', 'TOP_SECRET', 4)
ON DUPLICATE KEY UPDATE title = VALUES(title);

-- 6. 示例线索（可选；uk_page_clues_url_clue 存在时重复执行会忽略已存在记录）
INSERT IGNORE INTO page_clues (id, page_url, clue_id, clue_text, is_collectible) VALUES
(UUID(), '/wiki/space-history', 'CLUE_001', 'CSA成立于1972年', 1),
(UUID(), '/wiki/technology', 'CLUE_002', '光谱仪核心技术参数', 1),
(UUID(), '/wiki/personnel', 'CLUE_003', 'LAB-7421实验室位置', 1),
(UUID(), '/wiki/experiments', 'CLUE_004', '颜色频谱实验突破', 1),
(UUID(), '/wiki/classified', 'CLUE_005', '时空穿越技术真相', 1);
