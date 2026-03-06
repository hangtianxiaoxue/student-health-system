#!/bin/bash
set -Eeuo pipefail

PORT=5000
COZE_WORKSPACE_PATH="${COZE_WORKSPACE_PATH:-$(pwd)}"
NODE_ENV=development
DEPLOY_RUN_PORT=5000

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
echo "Starting HTTP service on port ${PORT} for dev..."

# 启动 Next.js 开发服务
npx next dev --webpack --port $PORT &
NEXT_PID=$!

# 等待服务启动
echo "Waiting for service to start..."
sleep 5

# 检查服务是否启动成功
if ! curl -s -f http://localhost:${PORT} > /dev/null 2>&1; then
    echo "Service failed to start."
    wait $NEXT_PID
    exit 1
fi

echo "✓ Service started successfully on port ${PORT}"

# 初始化定时任务
echo "Initializing scheduler..."
sleep 2
INIT_RESULT=$(curl -s "http://localhost:${PORT}/api/scheduler/init?internal=true" || echo "FAILED")

if echo "$INIT_RESULT" | grep -q '"success":true'; then
    echo "✓ Scheduler initialized successfully"
else
    echo "⚠ Scheduler initialization may have failed:"
    echo "$INIT_RESULT"
fi

echo ""
echo "============================================================"
echo "Development server is ready!"
echo "============================================================"
echo "URL: http://localhost:${PORT}"
echo "Logs: /app/work/logs/bypass/dev.log"
echo "============================================================"

# 等待 Next.js 进程
wait $NEXT_PID
