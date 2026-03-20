-- PJSP网站数据库初始化脚本
-- 在Supabase SQL编辑器中执行此脚本

-- 1. 创建users表
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phone_number VARCHAR(20) UNIQUE NOT NULL,
  display_name VARCHAR(100),
  user_level INTEGER DEFAULT 1,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. 创建user_permission_levels表
CREATE TABLE IF NOT EXISTS user_permission_levels (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id VARCHAR(255) NOT NULL,
  level INTEGER NOT NULL DEFAULT 1,
  description TEXT,
  granted_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. 创建permission_upgrade_logs表
CREATE TABLE IF NOT EXISTS permission_upgrade_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id VARCHAR(255) NOT NULL,
  old_level INTEGER NOT NULL,
  new_level INTEGER NOT NULL,
  upgrade_method VARCHAR(100) NOT NULL,
  upgrade_reason TEXT,
  metadata JSONB DEFAULT '{}',
  clues_used TEXT[] DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. 创建collected_clues表
CREATE TABLE IF NOT EXISTS collected_clues (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id VARCHAR(255) NOT NULL,
  clue_id VARCHAR(255) NOT NULL,
  collected_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(session_id, clue_id)
);

-- 5. 创建page_clues表
CREATE TABLE IF NOT EXISTS page_clues (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  page_url VARCHAR(500) NOT NULL,
  clue_id VARCHAR(255) NOT NULL,
  clue_text TEXT,
  is_collectible BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 6. 创建wiki_pages表
CREATE TABLE IF NOT EXISTS wiki_pages (
  id SERIAL PRIMARY KEY,
  page_id VARCHAR(100) UNIQUE NOT NULL,
  page_url VARCHAR(500) NOT NULL,
  title VARCHAR(200) NOT NULL,
  subtitle VARCHAR(200),
  content TEXT,
  classification VARCHAR(50) DEFAULT 'PUBLIC',
  breadcrumbs JSONB,
  required_level INTEGER DEFAULT 1,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 7. 创建性能优化索引
CREATE INDEX IF NOT EXISTS idx_users_phone ON users(phone_number);
CREATE INDEX IF NOT EXISTS idx_user_permission_levels_user_id ON user_permission_levels(user_id);
CREATE INDEX IF NOT EXISTS idx_permission_upgrade_logs_session_id ON permission_upgrade_logs(session_id);
CREATE INDEX IF NOT EXISTS idx_collected_clues_session_id ON collected_clues(session_id);
CREATE INDEX IF NOT EXISTS idx_wiki_pages_page_id ON wiki_pages(page_id);

-- 8. 插入测试数据（可选）
-- 插入一些示例Wiki页面
INSERT INTO wiki_pages (page_id, page_url, title, subtitle, classification, required_level) VALUES
('space-history', '/wiki/space-history', '项目空间历史', '联合航天局发展历程', 'CLASSIFIED', 2),
('technology', '/wiki/technology', '技术档案', '光谱仪核心技术与参数', 'SECRET', 3),
('personnel', '/wiki/personnel', '人员档案', '核心科研团队成员信息', 'SECRET', 3),
('experiments', '/wiki/experiments', '实验记录', '颜色频谱实验数据与结果', 'TOP_SECRET', 4),
('classified', '/wiki/classified', '机密档案', '项目SPACE真实目标档案', 'TOP_SECRET', 4)
ON CONFLICT (page_id) DO NOTHING;

-- 9. 插入一些示例线索
INSERT INTO page_clues (page_url, clue_id, clue_text, is_collectible) VALUES
('/wiki/space-history', 'CLUE_001', 'CSA成立于1972年', true),
('/wiki/technology', 'CLUE_002', '光谱仪核心技术参数', true),
('/wiki/personnel', 'CLUE_003', 'LAB-7421实验室位置', true),
('/wiki/experiments', 'CLUE_004', '颜色频谱实验突破', true),
('/wiki/classified', 'CLUE_005', '时空穿越技术真相', true)
ON CONFLICT DO NOTHING;

-- 10. 创建RLS策略（Row Level Security）
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_permission_levels ENABLE ROW LEVEL SECURITY;
ALTER TABLE permission_upgrade_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE collected_clues ENABLE ROW LEVEL SECURITY;

-- 允许用户查看和更新自己的数据
CREATE POLICY "Users can view own data" ON users FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own data" ON users FOR UPDATE USING (auth.uid() = id);

-- 允许基于session_id的访问
CREATE POLICY "Permission levels by session" ON user_permission_levels FOR ALL USING (true);
CREATE POLICY "Upgrade logs by session" ON permission_upgrade_logs FOR ALL USING (true);
CREATE POLICY "Collected clues by session" ON collected_clues FOR ALL USING (true);

-- 允许所有人查看公开的wiki页面
CREATE POLICY "Public wiki pages" ON wiki_pages FOR SELECT USING (classification = 'PUBLIC');
CREATE POLICY "Classified wiki pages" ON wiki_pages FOR SELECT USING (classification = 'CLASSIFIED');
CREATE POLICY "Secret wiki pages" ON wiki_pages FOR SELECT USING (classification = 'SECRET');
CREATE POLICY "Top secret wiki pages" ON wiki_pages FOR SELECT USING (classification = 'TOP_SECRET');

-- 允许所有人查看线索
CREATE POLICY "Public clues" ON page_clues FOR SELECT USING (is_collectible = true);

COMMIT;
