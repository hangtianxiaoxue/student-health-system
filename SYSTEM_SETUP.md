# 系统运行配置指南

## 概述

本系统已配置为支持自动运行，确保在服务器开机后自动启动，并按时执行自动填充任务。

---

## 一、系统运行机制

### 1.1 自动填充机制

系统使用 `node-cron` 定时任务框架，实现了以下功能：

- **晨检自动填充**：每天早上 8:00 左右自动执行
- **午检自动填充**：每天中午 12:00 左右自动执行
- **晚检自动填充**：每天下午 16:30 左右自动执行

**重要说明**：
- 定时任务每分钟检查一次是否需要执行（±5分钟容差）
- 只会覆盖标记为"自动填充"的记录，不影响手动填写的记录
- 需要先在系统中创建自动填充规则（路径：登录 → 自动填充 → 创建规则）

### 1.2 服务初始化机制

系统在启动时会自动初始化定时任务，无需手动干预。初始化流程：

1. 服务启动（Next.js 应用）
2. 自动调用初始化 API（`/api/_health/init`）
3. 启动定时任务（晨检、午检、晚检）
4. 开始按规则执行自动填充

---

## 二、服务器端配置

### 2.1 使用 PM2 进程管理器（推荐）

PM2 可以确保服务在崩溃后自动重启，并在服务器重启后自动启动。

#### 1. 安装 PM2

```bash
npm install -g pm2
# 或
pnpm add -g pm2
```

#### 2. 创建 PM2 配置文件

在项目根目录创建 `ecosystem.config.js`：

```javascript
module.exports = {
  apps: [{
    name: 'health-tracking-system',
    script: 'npx',
    args: 'next start --port 5000',
    cwd: '/workspace/projects',
    instances: 1,
    autorestart: true,
    watch: false,
    max_memory_restart: '1G',
    env: {
      NODE_ENV: 'production',
      PORT: 5000
    },
    error_file: '/app/work/logs/bypass/pm2-error.log',
    out_file: '/app/work/logs/bypass/pm2-out.log',
    log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
    post_update: ['npm install', 'pnpm run build']
  }]
};
```

#### 3. 启动服务

```bash
# 首次启动
cd /workspace/projects
pm2 start ecosystem.config.js

# 查看状态
pm2 status

# 查看日志
pm2 logs health-tracking-system

# 重启服务
pm2 restart health-tracking-system

# 停止服务
pm2 stop health-tracking-system
```

#### 4. 设置开机自启动

```bash
# 保存 PM2 进程列表
pm2 save

# 生成开机启动脚本
pm2 startup

# 根据提示执行生成的命令（通常需要 sudo）
```

### 2.2 使用 Systemd 服务（Linux 系统）

#### 1. 创建 Systemd 服务文件

```bash
sudo nano /etc/systemd/system/health-tracking.service
```

#### 2. 添加以下内容

```ini
[Unit]
Description=Health Tracking System
After=network.target

[Service]
Type=simple
User=your-username
WorkingDirectory=/workspace/projects
ExecStart=/usr/bin/npx next start --port 5000
Restart=always
RestartSec=10
Environment=NODE_ENV=production
Environment=PORT=5000
StandardOutput=append:/app/work/logs/bypass/app.log
StandardError=append:/app/work/logs/bypass/error.log

[Install]
WantedBy=multi-user.target
```

#### 3. 启用并启动服务

```bash
# 重载 systemd 配置
sudo systemctl daemon-reload

# 启用开机自启动
sudo systemctl enable health-tracking

# 启动服务
sudo systemctl start health-tracking

# 查看服务状态
sudo systemctl status health-tracking

# 查看日志
sudo journalctl -u health-tracking -f
```

### 2.3 使用 Docker（推荐用于生产环境）

#### 1. 创建 Dockerfile

在项目根目录创建 `Dockerfile`：

```dockerfile
FROM node:24-alpine

WORKDIR /app

# 安装 pnpm
RUN npm install -g pnpm

# 复制依赖文件
COPY package.json pnpm-lock.yaml ./

# 安装依赖
RUN pnpm install --frozen-lockfile

# 复制项目文件
COPY . .

# 构建项目
RUN pnpm run build

# 暴露端口
EXPOSE 5000

# 启动服务
CMD ["pnpm", "start"]
```

#### 2. 创建 docker-compose.yml

```yaml
version: '3.8'

services:
  app:
    build: .
    ports:
      - "5000:5000"
    environment:
      - NODE_ENV=production
      - PORT=5000
    restart: always
    volumes:
      - ./logs:/app/work/logs/bypass
    healthcheck:
      test: ["CMD", "wget", "-q", "--spider", "http://localhost:5000/api/_health/init"]
      interval: 30s
      timeout: 10s
      retries: 3
      start_period: 40s
```

#### 3. 启动服务

```bash
# 构建并启动
docker-compose up -d

# 查看日志
docker-compose logs -f

# 重启服务
docker-compose restart

# 停止服务
docker-compose down
```

---

## 三、客户端配置（电脑开机自动打开网页）

### 3.1 Windows 系统

#### 方法一：使用启动文件夹

1. 按 `Win + R`，输入 `shell:startup`，回车
2. 创建一个快捷方式：
   - 右键 → 新建 → 快捷方式
   - 输入网址：`http://localhost:5000` 或 `http://服务器IP:5000`
   - 命名为"学生疾病追踪系统"
3. 下次开机时会自动打开浏览器访问系统

#### 方法二：使用任务计划程序

1. 按 `Win + S`，搜索"任务计划程序"
2. 创建基本任务：
   - 名称：自动打开健康追踪系统
   - 触发器：当用户登录时
   - 操作：启动程序
   - 程序：`C:\Program Files\Google\Chrome\Application\chrome.exe`
   - 参数：`http://服务器IP:5000`
3. 完成，下次登录时自动打开

#### 方法三：使用批处理文件

1. 创建 `open-system.bat` 文件：

```batch
@echo off
start chrome.exe http://服务器IP:5000
```

2. 将此文件放入启动文件夹（`shell:startup`）

### 3.2 macOS 系统

#### 方法一：使用登录项

1. 系统设置 → 通用 → 登录项
2. 点击 "+" 添加：
   - 选择 Safari 或 Chrome 浏览器
3. 在浏览器中设置为启动时自动打开系统网址

#### 方法二：使用 Automator

1. 打开 Automator → 应用程序类型 → 新建
2. 选择"运行 AppleScript"
3. 输入：

```applescript
tell application "Safari"
    make new document at end of documents with properties {URL:"http://服务器IP:5000"}
    activate
end tell
```

4. 保存为应用程序
5. 添加到登录项

### 3.3 Linux 系统

创建 `.desktop` 文件：

```bash
nano ~/.config/autostart/health-tracking.desktop
```

添加内容：

```ini
[Desktop Entry]
Type=Application
Name=Health Tracking System
Exec=firefox http://服务器IP:5000
Icon=applications-internet
X-GNOME-Autostart-enabled=true
```

---

## 四、验证系统运行状态

### 4.1 检查服务状态

```bash
# 检查端口 5000 是否在监听
ss -tlnp | grep 5000

# 或使用 curl 测试
curl -I http://localhost:5000
```

### 4.2 查看自动填充日志

```bash
# 查看最近的日志
tail -f /app/work/logs/bypass/app.log

# 或查看开发日志
tail -f /app/work/logs/bypass/dev.log
```

### 4.3 手动触发初始化

```bash
curl http://localhost:5000/api/_health/init
```

预期返回：
```json
{
  "success": true,
  "message": "服务已初始化",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

### 4.4 检查定时任务

登录系统 → 自动填充，查看是否有正在运行的规则。

---

## 五、常见问题

### 5.1 服务无法启动

**问题**：启动后无法访问系统

**解决方案**：
1. 检查端口 5000 是否被占用：`ss -tlnp | grep 5000`
2. 查看错误日志：`tail -50 /app/work/logs/bypass/app.log`
3. 确保依赖已安装：`pnpm install`
4. 尝试重新构建：`pnpm run build`

### 5.2 自动填充未执行

**问题**：定时任务没有按时执行

**解决方案**：
1. 检查定时任务是否初始化：调用 `/api/_health/init`
2. 检查是否创建了自动填充规则
3. 检查规则日期是否包含今天
4. 查看日志确认是否有错误

### 5.3 电脑开机后服务未启动

**问题**：服务器重启后服务没有自动启动

**解决方案**：
1. 如果使用 PM2：检查 `pm2 save` 是否执行
2. 如果使用 Systemd：检查 `systemctl enable health-tracking` 是否执行
3. 如果使用 Docker：检查 `restart: always` 配置

---

## 六、维护建议

1. **定期备份数据**：定期导出学生和健康记录数据
2. **监控日志**：定期检查日志文件，及时发现错误
3. **更新系统**：定期更新依赖包，修复安全漏洞
4. **性能优化**：如果数据量大，考虑分页查询或添加缓存

---

## 七、技术支持

如有问题，请查看日志文件：
- 应用日志：`/app/work/logs/bypass/app.log`
- 开发日志：`/app/work/logs/bypass/dev.log`
- PM2 日志：`/app/work/logs/bypass/pm2-*.log`

或联系系统管理员获取支持。
