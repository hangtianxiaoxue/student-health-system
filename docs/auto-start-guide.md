# 定时任务自动启动配置指南

本文档说明如何配置系统，确保开机后自动启动定时任务。

## 目录

- [当前实现](#当前实现)
- [开发环境](#开发环境)
- [生产环境](#生产环境)
- [系统级自动启动（可选）](#系统级自动启动可选)
- [验证方法](#验证方法)
- [故障排查](#故障排查)

---

## 当前实现

### 自动初始化机制

系统已经实现了多层次自动初始化机制：

1. **应用级初始化**：
   - 文件：`src/lib/service-init.ts`
   - 功能：启动时自动初始化定时任务
   - 触发方式：通过健康检查接口 `/api/_health/init` 调用

2. **脚本级初始化**：
   - 开发环境：`scripts/dev.sh`
   - 生产环境：`scripts/start.sh`
   - 功能：启动服务后自动调用初始化接口

3. **定时任务管理**：
   - 文件：`src/lib/scheduler.ts`
   - 功能：管理晨检、午检、晚检的定时任务
   - 执行频率：每分钟检查一次规则

---

## 开发环境

### 启动方式

使用 Coze CLI 启动开发环境：

```bash
coze dev
```

### 自动初始化流程

1. 执行 `scripts/dev.sh`
2. 启动 Next.js 开发服务器（端口 5000）
3. 等待服务启动完成（5秒）
4. 调用 `/api/scheduler/init` 接口初始化定时任务
5. 显示初始化结果

### 输出示例

```bash
$ coze dev

Clearing port 5000 before start.
Port 5000 is free.
Starting HTTP service on port 5000 for dev...
Waiting for service to start...
✓ Service started successfully on port 5000
Initializing scheduler...
✓ Scheduler initialized successfully

============================================================
Development server is ready!
============================================================
URL: http://localhost:5000
Logs: /app/work/logs/bypass/dev.log
============================================================
```

### 日志验证

查看定时任务日志：

```bash
tail -f /app/work/logs/bypass/dev.log
```

应该看到类似以下日志：

```
[2026-03-06T00:00:00.000Z] 开始执行 morning 自动填充...
[2026-03-06T00:00:00.050Z] morning 自动填充完成: 总处理 10 条, 成功 10 条, 跳过 0 条
[2026-03-06T00:01:00.000Z] 开始执行 noon 自动填充...
```

---

## 生产环境

### 启动方式

使用 Coze CLI 启动生产环境：

```bash
coze start
```

### 自动初始化流程

1. 执行 `scripts/start.sh`
2. 启动 Next.js 生产服务器（端口 5000，后台运行）
3. 等待服务启动完成（10秒）
4. 调用 `/api/scheduler/init` 接口初始化定时任务
5. 显示初始化结果和服务信息

### 输出示例

```bash
$ coze start

Starting HTTP service on port 5000 for deploy...
Waiting for service to start...
✓ Service started successfully on port 5000
✓ Service PID: 12345
Initializing service tasks...
✓ Service initialization completed

============================================================
Service is ready!
============================================================
URL: http://localhost:5000
Logs: tail -f /app/work/logs/bypass/app.log
============================================================
```

### 后台运行

生产环境下，服务以守护进程方式运行：

- 进程 ID：显示在启动日志中
- 日志文件：`/app/work/logs/bypass/app.log`
- 自动重启：进程崩溃后需要手动重启

---

## 系统级自动启动（可选）

### 使用 systemd 服务

如果需要在系统开机时自动启动应用，可以创建 systemd 服务。

### 创建服务文件

创建文件 `/etc/systemd/system/student-health-system.service`：

```ini
[Unit]
Description=Student Health System
After=network.target

[Service]
Type=simple
User=www-data
WorkingDirectory=/workspace/projects
ExecStart=/usr/local/bin/coze start
ExecStop=/usr/local/bin/coze stop
Restart=always
RestartSec=10
Environment=NODE_ENV=production
Environment=PORT=5000

[Install]
WantedBy=multi-user.target
```

### 启用并启动服务

```bash
# 重新加载 systemd 配置
sudo systemctl daemon-reload

# 启用开机自启
sudo systemctl enable student-health-system.service

# 启动服务
sudo systemctl start student-health-system.service

# 查看服务状态
sudo systemctl status student-health-system.service

# 查看服务日志
sudo journalctl -u student-health-system.service -f
```

### 停止和禁用服务

```bash
# 停止服务
sudo systemctl stop student-health-system.service

# 禁用开机自启
sudo systemctl disable student-health-system.service
```

---

## 验证方法

### 1. 检查服务是否运行

```bash
curl -I http://localhost:5000
```

应该返回 HTTP 200 或 307 响应。

### 2. 检查定时任务状态

访问健康检查接口：

```bash
curl http://localhost:5000/api/scheduler/init
```

响应示例：

```json
{
  "success": true,
  "status": {
    "initialized": true,
    "morningTaskRunning": true,
    "noonTaskRunning": true,
    "eveningTaskRunning": true
  }
}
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

### 4. 检查进程

```bash
# 查看端口占用
ss -tuln | grep 5000

# 查看进程
ps aux | grep next
```

---

## 故障排查

### 问题 1：服务启动但定时任务未初始化

**症状**：
- 服务可以访问
- 但定时任务日志为空
- 手动触发自动填充失败

**解决方案**：

1. 手动调用初始化接口：
   ```bash
   curl -X POST http://localhost:5000/api/scheduler/init
   ```

2. 检查日志：
   ```bash
   tail -n 100 /app/work/logs/bypass/app.log
   ```

3. 检查是否有校医账号：
   ```bash
   curl http://localhost:5000/api/users
   ```

### 问题 2：定时任务执行但无数据填充

**症状**：
- 日志显示任务执行
- 但填充记录数为 0

**可能原因**：
1. 规则年份不匹配
2. 规则日期不匹配
3. 规则关联的班级没有学生
4. 规则状态未启用

**解决方案**：

1. 检查规则配置：
   ```bash
   curl http://localhost:5000/api/debug/auto-fill-rule
   ```

2. 检查班级学生数据：
   ```bash
   curl http://localhost:5000/api/debug/class-students
   ```

3. 检查规则映射：
   ```bash
   curl "http://localhost:5000/api/debug/rule-class-mapping?ruleId=xxx"
   ```

### 问题 3：服务启动失败

**症状**：
- 启动脚本报错
- 服务无法访问

**解决方案**：

1. 检查端口占用：
   ```bash
   ss -tuln | grep 5000
   ```

2. 检查日志：
   ```bash
   tail -n 100 /app/work/logs/bypass/app.log
   tail -n 100 /app/work/logs/bypass/dev.log
   ```

3. 重启服务：
   ```bash
   # 开发环境
   coze dev

   # 生产环境
   coze start
   ```

### 问题 4：定时任务时间不执行

**症状**：
- 定时任务在规则时间没有执行

**可能原因**：
1. 时间容差（±5分钟）未触发
2. 服务重启导致任务丢失
3. 系统时间不正确

**解决方案**：

1. 检查系统时间：
   ```bash
   date
   ```

2. 手动触发测试：
   ```bash
   curl -X POST http://localhost:5000/api/auto-fill/trigger \
     -H 'Content-Type: application/json' \
     -d '{"date":"2026-03-06","checkType":"morning"}'
   ```

3. 重新初始化定时任务：
   ```bash
   curl -X POST http://localhost:5000/api/scheduler/init
   ```

---

## 最佳实践

### 1. 定期检查服务状态

创建定时检查脚本 `scripts/health-check.sh`：

```bash
#!/bin/bash
# 健康检查脚本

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

### 2. 日志轮转

配置日志轮转，避免日志文件过大：

创建 `/etc/logrotate.d/student-health-system`：

```
/app/work/logs/bypass/*.log {
    daily
    rotate 7
    compress
    delaycompress
    notifempty
    create 0644 www-data www-data
}
```

### 3. 监控告警

配置监控和告警机制，及时发现服务异常：

- 服务不可访问
- 定时任务未执行
- 数据库连接失败
- 磁盘空间不足

---

## 总结

### 当前实现特点

✅ **自动初始化**：服务启动时自动初始化定时任务
✅ **多重保障**：脚本级和应用级双重初始化
✅ **易于部署**：使用 Coze CLI 简化部署流程
✅ **日志完善**：详细的日志输出便于排查问题
✅ **状态可查**：提供健康检查接口

### 配置建议

1. **开发环境**：使用 `coze dev` 自动启动和初始化
2. **生产环境**：使用 `coze start` 自动启动和初始化
3. **系统级自动启动**：可选配置 systemd 服务
4. **定期检查**：使用健康检查脚本监控服务状态

### 维护建议

1. 定期检查服务日志
2. 监控定时任务执行情况
3. 定期备份数据库
4. 及时更新系统和依赖
