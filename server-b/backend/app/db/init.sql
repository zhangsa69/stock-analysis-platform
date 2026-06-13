-- ============================================
-- 股票分析平台 - 数据库初始化脚本
-- 点数制：1 点 = 1 元
-- ============================================

-- 启用 UUID 扩展
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 用户表（账户点数制，1点 = 1元）
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    points DECIMAL(10,2) DEFAULT 0.00,
    is_admin BOOLEAN DEFAULT FALSE,
    is_verified BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- 卡密表（管理员预生成，面值单位为点数）
CREATE TABLE IF NOT EXISTS card_keys (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code VARCHAR(32) UNIQUE NOT NULL,
    type VARCHAR(20) NOT NULL CHECK (type IN ('us_stock', 'cn_stock', 'points')),
    value DECIMAL(10,2) NOT NULL,
    status VARCHAR(10) DEFAULT 'active' CHECK (status IN ('active', 'used', 'expired')),
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW(),
    used_at TIMESTAMP,
    used_by UUID REFERENCES users(id)
);

-- 交易流水表（点数变动记录）
CREATE TABLE IF NOT EXISTS transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) NOT NULL,
    type VARCHAR(10) NOT NULL CHECK (type IN ('recharge', 'consume', 'refund')),
    points DECIMAL(10,2) NOT NULL,
    points_after DECIMAL(10,2) NOT NULL,
    card_code VARCHAR(32),
    task_id UUID,
    note TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);

-- 分析任务表
CREATE TABLE IF NOT EXISTS analysis_tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) NOT NULL,
    market VARCHAR(2) NOT NULL CHECK (market IN ('US', 'CN')),
    stock_name VARCHAR(255) NOT NULL,
    stock_code VARCHAR(50) NOT NULL,
    user_email VARCHAR(255) NOT NULL,
    points_used DECIMAL(10,2) NOT NULL,
    status VARCHAR(20) DEFAULT 'queued' CHECK (status IN ('queued', 'processing', 'completed', 'failed', 'dead')),
    retry_count INTEGER DEFAULT 0,
    error_message TEXT,
    hermes_instruction TEXT,
    created_at TIMESTAMP DEFAULT NOW(),
    started_at TIMESTAMP,
    completed_at TIMESTAMP
);

-- 索引
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_card_keys_code ON card_keys(code);
CREATE INDEX IF NOT EXISTS idx_card_keys_status ON card_keys(status);
CREATE INDEX IF NOT EXISTS idx_transactions_user_id ON transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_transactions_created_at ON transactions(created_at);
CREATE INDEX IF NOT EXISTS idx_analysis_tasks_user_id ON analysis_tasks(user_id);
CREATE INDEX IF NOT EXISTS idx_analysis_tasks_status ON analysis_tasks(status);

-- 插入默认管理员（密码: admin123，上线后必须修改）
-- bcrypt hash of 'admin123'
INSERT INTO users (email, password_hash, points, is_admin, is_verified)
VALUES ('admin@stock-analysis.com', '$2b$12$LJ3m4ys3LkBCVxJGqOjPGuR3VqMIGTeTdVKLPqMZs8GLhBZQJqXKu', 0.00, TRUE, TRUE)
ON CONFLICT (email) DO NOTHING;

-- 插入测试卡密（开发测试用）
INSERT INTO card_keys (code, type, value, status) VALUES
    ('TEST-US-00000001', 'us_stock', 3, 'active'),
    ('TEST-CN-00000001', 'cn_stock', 1, 'active'),
    ('TEST-PT-00000001', 'points', 10, 'active'),
    ('TEST-US-00000002', 'us_stock', 3, 'used'),
    ('TEST-CN-00000002', 'cn_stock', 1, 'expired')
ON CONFLICT (code) DO NOTHING;
