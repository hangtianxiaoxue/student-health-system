#!/bin/bash
set -Eeuo pipefail

COZE_WORKSPACE_PATH="${COZE_WORKSPACE_PATH:-$(pwd)}"
PORT=5000
DEPLOY_RUN_PORT="${DEPLOY_RUN_PORT:-$PORT}"

cd "${COZE_WORKSPACE_PATH}"

echo "Starting HTTP service on port ${DEPLOY_RUN_PORT} for deploy..."

# 启动 Next.js 生产服务（后台运行）
npx next start --port ${DEPLOY_RUN_PORT} > /app/work/logs/bypass/app.log 2>&1 &
NEXT_PID=$!

# 等待服务启动
echo "Waiting for service to start..."
sleep 10

# 检查服务是否启动成功
if ! curl -s -f http://localhost:${DEPLOY_RUN_PORT} > /dev/null 2>&1; then
    echo "Service failed to start. Check logs:"
    tail -n 50 /app/work/logs/bypass/app.log
    exit 1
fi

echo "✓ Service started successfully on port ${DEPLOY_RUN_PORT}"
echo "✓ Service PID: ${NEXT_PID}"

# 初始化服务（定时任务）
echo "Initializing service tasks..."
sleep 2
INIT_RESULT=$(curl -s "http://localhost:${DEPLOY_RUN_PORT}/api/scheduler/init?internal=true" || echo "FAILED")

if echo "$INIT_RESULT" | grep -q '"success":true'; then
    echo "✓ Service initialization completed"
    echo "$INIT_RESULT"
else
    echo "⚠ Service initialization may have failed:"
    echo "$INIT_RESULT"
fi

echo ""
echo "============================================================"
echo "Service is ready!"
echo "============================================================"
echo "URL: http://localhost:${DEPLOY_RUN_PORT}"
echo "Logs: tail -f /app/work/logs/bypass/app.log"
echo "============================================================"

# 等待 Next.js 进程
wait $NEXT_PID
