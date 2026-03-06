#!/bin/bash
set -Eeuo pipefail

COZE_WORKSPACE_PATH="${COZE_WORKSPACE_PATH:-$(pwd)}"
PORT=5000
DEPLOY_RUN_PORT="${DEPLOY_RUN_PORT:-$PORT}"

cd "${COZE_WORKSPACE_PATH}"

kill_port_if_listening() {
    local pids
    pids=$(ss -H -lntp 2>/dev/null | awk -v port="${DEPLOY_RUN_PORT}" '$4 ~ ":"port"$"' | grep -o 'pid=[0-9]*' | cut -d= -f2 | paste -sd' ' - || true)
    if [[ -z "${pids}" ]]; then
      echo "Port ${DEPLOY_RUN_PORT} is free."
      return
    fi
    echo "Port ${DEPLOY_RUN_PORT} in use by PIDs: ${pids} (SIGKILL)"
    echo "${pids}" | xargs -I {} kill -9 {}
    sleep 1
    pids=$(ss -H -lntp 2>/dev/null | awk -v port="${DEPLOY_RUN_PORT}" '$4 ~ ":"port"$"' | grep -o 'pid=[0-9]*' | cut -d= -f2 | paste -sd' ' - || true)
    if [[ -n "${pids}" ]]; then
      echo "Warning: port ${DEPLOY_RUN_PORT} still busy after SIGKILL, PIDs: ${pids}"
    else
      echo "Port ${DEPLOY_RUN_PORT} cleared."
    fi
}

echo "Clearing port ${PORT} before start."
kill_port_if_listening
echo "Starting HTTP service on port ${PORT} for production..."

# 启动 Next.js 生产服务（后台运行）
npx next start --port ${PORT} > /app/work/logs/bypass/app.log 2>&1 &
NEXT_PID=$!

# 等待服务启动
echo "Waiting for service to start..."
sleep 10

# 检查服务是否启动成功
if ! curl -s -f http://localhost:${PORT} > /dev/null 2>&1; then
    echo "Service failed to start. Check logs:"
    tail -n 50 /app/work/logs/bypass/app.log
    exit 1
fi

echo "✓ Service started successfully on port ${PORT}"
echo "✓ Service PID: ${NEXT_PID}"

# 初始化服务（定时任务）
echo "Initializing service tasks..."
INIT_RESULT=$(curl -s -X GET http://localhost:${PORT}/api/_health/init || echo "FAILED")

if [[ "$INIT_RESULT" == *"success":"true"* ]]; then
    echo "✓ Service initialization completed"
else
    echo "⚠ Service initialization may have failed:"
    echo "$INIT_RESULT"
fi

echo ""
echo "=".repeat(60)
echo "Service is ready!"
echo "=".repeat(60)
echo "URL: http://localhost:${PORT}"
echo "Logs: tail -f /app/work/logs/bypass/app.log"
echo "=".repeat(60)

# 等待 Next.js 进程
wait $NEXT_PID
