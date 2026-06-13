#!/bin/bash
# ============================================
# 股票分析平台 - 远程部署脚本
# 用法: ./deploy.sh <服务器IP> [SSH用户] [SSH端口]
# 示例: ./deploy.sh 192.168.1.100 root 22
# ============================================
set -e

SERVER_IP="${1:?请指定服务器 IP}"
SSH_USER="${2:-root}"
SSH_PORT="${3:-22}"
REMOTE_PATH="~/stock-analysis-platform"

echo "========================================"
echo "  股票分析平台 - 远程部署"
echo "  目标: ${SSH_USER}@${SERVER_IP}:${SSH_PORT}"
echo "========================================"

# 1. 上传代码
echo ""
echo ">>> [1/3] 上传代码到服务器..."
rsync -avz \
    --exclude 'node_modules' \
    --exclude '__pycache__' \
    --exclude '*.pyc' \
    --exclude '.git' \
    --exclude 'venv' \
    --exclude '.venv' \
    --exclude 'dist' \
    -e "ssh -p ${SSH_PORT}" \
    ./ "${SSH_USER}@${SERVER_IP}:${REMOTE_PATH}/"

# 2. 远程部署
echo ""
echo ">>> [2/3] 远程构建并启动 Docker 服务..."
ssh -p "${SSH_PORT}" "${SSH_USER}@${SERVER_IP}" << 'ENDSSH'
cd ~/stock-analysis-platform

# 如果 .env 不存在，从模板创建
if [ ! -f .env ]; then
    echo ""
    echo "⚠️  首次部署：请先配置 .env 文件！"
    cp .env.example .env
    echo "已创建 .env 模板，请编辑后重新运行："
    echo "  cd ~/stock-analysis-platform"
    echo "  nano .env"
    echo "  ./deploy.sh <IP>"
    exit 1
fi

# 拉取最新镜像并启动
docker compose down --remove-orphans 2>/dev/null || true
docker compose up -d --build

echo ""
echo ">>> 等待服务启动（15秒）..."
sleep 15

# 检查状态
echo ""
echo ">>> 服务状态:"
docker compose ps
ENDSSH

# 3. 完成
echo ""
echo "========================================"
echo "  部署完成！"
echo ""
echo "  前端: http://${SERVER_IP}"
echo "  API文档: http://${SERVER_IP}:8000/docs"
echo ""
echo "  管理员账号: admin@stock-analysis.com"
echo "  管理员密码: admin123（请尽快修改！）"
echo "========================================"
