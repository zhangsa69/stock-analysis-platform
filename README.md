# 📈 股票分析平台 (Stock Analysis Platform)

基于 AI 的股票智能分析平台，支持**美股**和**A股**的自动化分析报告生成。

---

## 🚀 一键部署（Docker）

### 前置要求

- **Docker** >= 24.0
- **Docker Compose** >= 2.20

### 部署步骤

```bash
# 1. 克隆项目
git clone https://github.com/YOUR_USERNAME/stock-analysis-platform.git
cd stock-analysis-platform

# 2. 配置环境变量
cp .env.example .env
nano .env   # 修改数据库密码、JWT密钥等

# 3. 一键启动（首次构建约 5 分钟）
docker compose up -d

# 4. 查看运行状态
docker compose ps
```

### 访问地址

| 服务 | 地址 |
|------|------|
| 前端页面 | http://服务器IP |
| API 文档 | http://服务器IP:8000/docs |

### 默认管理员

| 邮箱 | 密码 |
|------|------|
| admin@stock-analysis.com | admin123 |

> ⚠️ **生产环境务必修改默认密码！**

---

## 🏗️ 技术架构

```
用户浏览器 (React)
       │
       ▼
  Nginx :80 ──► FastAPI :8000 ──► PostgreSQL :5432
                    │              Redis :6379
                    ▼
              Hermes AI 引擎 ──► 股票分析报告
```

| 层级 | 技术 |
|------|------|
| 前端 | React 18 + TypeScript + Tailwind CSS + Vite |
| 后端 | FastAPI (Python 3.12) + SQLAlchemy 异步 |
| 数据库 | PostgreSQL 15 |
| 缓存/队列 | Redis 7 |
| AI 引擎 | Hermes (OpenAI 兼容接口) |
| 容器化 | Docker + Docker Compose |

---

## 📦 项目结构

```
stock-analysis-platform/
├── docker-compose.yml       # 一键部署编排
├── .env.example             # 环境变量模板
├── deploy.sh                # 远程部署脚本
├── docker/                  # Docker 构建文件
│   ├── Dockerfile.backend
│   ├── Dockerfile.frontend
│   └── nginx.conf
├── mock-hermes/             # Mock AI 引擎
├── server-b/
│   ├── backend/             # FastAPI 后端
│   └── frontend/            # React 前端
└── server-a/                # Hermes 网关（可选）
```

---

## 🔧 常用命令

```bash
# 查看日志
docker compose logs -f backend

# 重启后端
docker compose restart backend

# 停止所有服务
docker compose down

# 清理数据（慎用！）
docker compose down -v
```

---

## 📝 环境变量说明

| 变量 | 说明 | 默认值 |
|------|------|--------|
| POSTGRES_USER | 数据库用户名 | stock_user |
| POSTGRES_PASSWORD | 数据库密码 | **必须修改** |
| POSTGRES_DB | 数据库名 | stock_analysis |
| HERMES_API_URL | AI 引擎地址 | mock-hermes:8642 |
| HERMES_API_KEY | AI 引擎密钥 | **必须修改** |
| JWT_SECRET_KEY | JWT 签名密钥 | **必须修改** |
| JWT_EXPIRE_MINUTES | Token 过期时间 | 1440 (24h) |
