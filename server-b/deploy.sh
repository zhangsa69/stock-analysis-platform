#!/bin/bash
# ============================================
# 部署脚本 - 部署服务器 B 到远程 Ubuntu 服务器
# 用法: ./deploy.sh <服务器IP> [SSH端口]
# ============================================
set -e

SERVER_B_IP="${1:?请指定服务器 B 的 IP 地址}"
SERVER_B_PORT="${2:-22}"
REMOTE_PATH="~/stock-analysis"

echo ">>> 1. 上传代码到服务器 B (${SERVER_B_IP}:${SERVER_B_PORT}) ..."
ssh -p "$SERVER_B_PORT" "root@${SERVER_B_IP}" "mkdir -p ${REMOTE_PATH}" 2>/dev/null || ssh -p "$SERVER_B_PORT" "ubuntu@${SERVER_B_IP}" "mkdir -p ${REMOTE_PATH}" 2>/dev/null

# 尝试不同用户名
SSH_USER="root"
ssh -p "$SERVER_B_PORT" -o ConnectTimeout=5 "${SSH_USER}@${SERVER_B_IP}" "echo ok" 2>/dev/null || SSH_USER="ubuntu"

echo ">>> 使用用户: ${SSH_USER}"

# 上传 server-b 目录到远程
rsync -avz --exclude 'node_modules' --exclude '__pycache__' --exclude 'venv' \
    -e "ssh -p ${SERVER_B_PORT}" \
    ./ "ssh ${SSH_USER}@${SERVER_B_IP}:${REMOTE_PATH}/"

echo ">>> 2. 远程构建并启动 Docker 服务 ..."
ssh -p "$SERVER_B_PORT" "${SSH_USER}@${SERVER_B_IP}" << 'ENDSSH'
cd ~/stock-analysis

# 复制环境变量文件
if [ ! -f .env ]; then
    cp .env.example .env 2>/dev/null || true
    echo "请编辑 .env 文件填入实际配置: nano ~/stock-analysis/.env"
fi

# 拉取镜像并启动
docker compose up -d --build

echo ""
echo ">>> 等待服务启动..."
sleep 10

# 检查服务状态
docker compose ps

echo ""
echo "============================================"
echo "  部署完成!"
echo "  前端: http://$(hostname -I | awk '{print $1}'):3000"
echo "  API:  http://$(hostname -I | awk '{print $1}'):8000/docs"
echo "============================================"
ENDSSH

echo ""
echo ">>> 3. 提醒：服务器 A 配置"
echo "请在服务器 A 上确认 Hermes .env 已启用 API Server:"
echo "  API_SERVER_ENABLED=true"
echo "  API_SERVER_PORT=8642"
echo "  API_SERVER_HOST=0.0.0.0"
echo "  API_SERVER_KEY=与服务器B .env 中的 HERMES_API_KEY 一致"
echo ""
echo ">>> 全部完成!"
