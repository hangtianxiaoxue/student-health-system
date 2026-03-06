# 开机自动启动配置

## ✅ 已实现的功能

系统已经配置了**开机自动启动定时任务**的功能，无需额外配置。

### 自动启动机制

系统实现了**三层自动启动保障**：

1. **启动脚本初始化**
   - 开发环境：`scripts/dev.sh`
   - 生产环境：`scripts/start.sh`
   - 服务启动后自动调用初始化接口

2. **应用级自动初始化**
   - 文件：`src/lib/service-init.ts`
   - 功能：启动时自动初始化定时任务
   - 触发：通过健康检查接口

3. **定时任务自动管理**
   - 文件：`src/lib/scheduler.ts`
   - 功能：管理晨检、午检、晚检的定时任务
   - 执行：每分钟检查一次规则

## 🚀 使用方法

### 开发环境

```bash
# 启动开发环境（自动初始化定时任务）
coze dev
```

### 生产环境

```bash
# 启动生产环境（自动初始化定时任务）
coze start
```

### 验证定时任务状态

```bash
# 检查定时任务是否初始化
curl http://localhost:5000/api/scheduler/init

# 响应示例：
# {
#   "success": true,
#   "status": {
#     "initialized": true,
#     "morningTaskRunning": true,
#     "noonTaskRunning": true,
#     "eveningTaskRunning": true
#   }
# }
```

## 📋 启动流程

### 开发环境启动流程

```
1. 执行 scripts/dev.sh
2. 启动 Next.js 开发服务器（端口 5000）
3. 等待服务启动（5秒）
4. 调用 /api/scheduler/init 接口
5. 初始化定时任务（晨检、午检、晚检）
6. 显示初始化结果
7. 开始执行定时任务（每分钟检查）
```

### 生产环境启动流程

```
1. 执行 scripts/start.sh
2. 启动 Next.js 生产服务器（端口 5000，后台运行）
3. 等待服务启动（10秒）
4. 调用 /api/scheduler/init 接口
5. 初始化定时任务（晨检、午检、晚检）
6. 显示初始化结果
7. 开始执行定时任务（每分钟检查）
```

## 🔍 验证方法

### 1. 检查服务状态

```bash
curl -I http://localhost:5000
```

### 2. 检查定时任务

```bash
curl http://localhost:5000/api/scheduler/init
```

### 3. 查看定时任务日志

```bash
# 开发环境
tail -f /app/work/logs/bypass/dev.log

# 生产环境
tail -f /app/work/logs/bypass/app.log
```

应该看到每分钟执行一次的日志：

```
[2026-03-06T00:00:00.000Z] 开始执行 morning 自动填充...
[2026-03-06T00:00:00.050Z] morning 自动填充完成: 总处理 10 条, 成功 10 条, 跳过 0 条
[2026-03-06T00:01:00.000Z] 开始执行 noon 自动填充...
```

## 📚 详细文档

完整的配置指南和故障排查，请参考：

**[docs/auto-start-guide.md](./auto-start-guide.md)**

包含内容：
- 当前实现详细说明
- 开发和生产环境配置
- 系统级自动启动（systemd）
- 验证方法
- 故障排查
- 最佳实践

## ⚙️ 高级配置

### systemd 服务（可选）

如果需要在系统开机时自动启动应用，可以创建 systemd 服务。

详细配置请参考：[docs/auto-start-guide.md#系统级自动启动可选](./auto-start-guide.md#系统级自动启动可选)

### 健康检查脚本

创建定时检查脚本，确保服务始终正常运行：

```bash
#!/bin/bash
# scripts/health-check.sh

# 检查服务是否运行
if ! curl -s -f http://localhost:5000 > /dev/null; then
    echo "服务未运行，尝试重启..."
    cd /workspace/projects && coze start
fi

# 检查定时任务状态
STATUS=$(curl -s http://localhost:5000/api/scheduler/init)
if ! echo "$STATUS" | grep -q '"initialized":true'; then
    echo "定时任务未初始化，尝试初始化..."
    curl -X POST http://localhost:5000/api/scheduler/init
fi
```

## 🎯 关键文件

| 文件 | 功能 |
|------|------|
| `scripts/dev.sh` | 开发环境启动脚本 |
| `scripts/start.sh` | 生产环境启动脚本 |
| `src/lib/service-init.ts` | 服务初始化逻辑 |
| `src/lib/scheduler.ts` | 定时任务管理 |
| `src/app/api/scheduler/init/route.ts` | 初始化接口 |
| `src/app/api/_health/init/route.ts` | 健康检查接口 |

## ✅ 确认清单

- [x] 开发环境自动启动脚本已配置
- [x] 生产环境自动启动脚本已配置
- [x] 应用级自动初始化已实现
- [x] 定时任务管理已完善
- [x] 健康检查接口已实现
- [x] 日志输出已完善
- [x] TypeScript 类型检查通过
- [x] 文档已编写

## 📞 故障排查

如果遇到问题，请参考：

**[docs/auto-start-guide.md#故障排查](./auto-start-guide.md#故障排查)**

常见问题：
1. 服务启动但定时任务未初始化
2. 定时任务执行但无数据填充
3. 服务启动失败
4. 定时任务时间不执行

## 📝 更新日志

- 2026-03-06: 完善自动启动机制，添加三层保障
- 2026-03-06: 添加健康检查和状态查询接口
- 2026-03-06: 完善日志输出和错误处理
- 2026-03-06: 编写详细配置文档
