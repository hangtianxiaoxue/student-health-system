#!/bin/bash
# 快速检查定时任务状态

echo "============================================================"
echo "定时任务状态检查"
echo "============================================================"

# 1. 检查服务是否运行
echo ""
echo "[1/4] 检查服务状态..."
if curl -s -f http://localhost:5000 > /dev/null 2>&1; then
    echo "✓ 服务运行正常 (http://localhost:5000)"
else
    echo "✗ 服务未运行或无法访问"
    exit 1
fi

# 2. 检查定时任务初始化状态
echo ""
echo "[2/4] 检查定时任务初始化状态..."
SCHEDULER_STATUS=$(curl -s http://localhost:5000/api/scheduler/init 2>&1)
echo "$SCHEDULER_STATUS" | python3 -m json.tool 2>/dev/null || echo "$SCHEDULER_STATUS"

if echo "$SCHEDULER_STATUS" | grep -q '"success":true'; then
    echo "✓ 定时任务已初始化"
else
    echo "⚠ 定时任务可能未初始化"
fi

# 3. 检查最近的定时任务日志
echo ""
echo "[3/4] 检查最近的定时任务日志..."
echo "最近10条日志："
tail -n 100 /app/work/logs/bypass/dev.log 2>/dev/null | grep -E "自动填充|Scheduler" | tail -10

# 4. 检查进程状态
echo ""
echo "[4/4] 检查进程状态..."
PORT_PID=$(ss -lptn 'sport = :5000' 2>/dev/null | grep -o 'pid=[0-9]*' | cut -d= -f2 | head -1)
if [ -n "$PORT_PID" ]; then
    echo "✓ 进程运行中 (PID: $PORT_PID)"
else
    echo "✗ 未找到运行中的进程"
fi

echo ""
echo "============================================================"
echo "检查完成"
echo "============================================================"
echo ""
echo "查看完整日志："
echo "  tail -f /app/work/logs/bypass/dev.log"
echo ""
echo "重新初始化定时任务："
echo "  curl -X POST http://localhost:5000/api/scheduler/init"
echo ""
