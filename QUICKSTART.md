# 快速启动指南

## 一键启动服务

### 开发环境（带自动初始化）

```bash
cd /workspace/projects
./scripts/dev-with-init.sh
```

### 生产环境（带自动初始化）

```bash
cd /workspace/projects
./scripts/start-with-init.sh
```

---

## 验证服务状态

```bash
# 检查端口
curl -I http://localhost:5000

# 查看日志
tail -f /app/work/logs/bypass/dev.log  # 开发环境
tail -f /app/work/logs/bypass/app.log  # 生产环境
```

---

## 访问系统

### 局域网访问

如果服务器和客户端在同一局域网：

1. **查看服务器IP**：
   ```bash
   # Linux/Mac
   hostname -I
   
   # Windows
   ipconfig
   ```

2. **在客户端浏览器访问**：
   ```
   http://服务器IP:5000
   ```
   例如：`http://192.168.1.100:5000`

### 局域网动态IP访问（推荐）

如果服务器IP会自动变化（DHCP），请使用以下方法：

#### 方法1：使用发现脚本

**Windows**：
```bash
# 双击运行
scripts\find-server.bat
```

**Linux/Mac**：
```bash
chmod +x scripts/find-server.sh
./scripts/find-server.sh
```

#### 方法2：配置hosts文件

**Windows**：
```bash
# 右键以管理员身份运行
scripts\setup-hosts.bat
```

按照提示输入服务器IP和自定义域名（如：`health-server.local`）

**Linux/Mac**：
```bash
sudo nano /etc/hosts
# 添加：192.168.1.100    health-server.local
```

配置后使用：`http://health-server.local:5000`

**详细配置方法**：详见 [DYNAMIC_IP_SOLUTION.md](./DYNAMIC_IP_SOLUTION.md)

---

## 自动填充配置

1. 登录系统（校医账号）
2. 导航到"自动填充"
3. 点击"创建规则"
4. 填写规则信息（班级、日期、时间）
5. 保存并启用规则

系统将自动按时执行填充任务。

---

## 电脑开机自动打开网页

### 局域网IP固定时

#### Windows

创建快捷方式：
- 路径：`shell:startup`（按 Win+R 输入）
- 目标：浏览器 + `http://服务器IP:5000`

#### macOS

系统设置 → 通用 → 登录项 → 添加浏览器

#### Linux

创建自动启动文件：
```bash
~/.config/autostart/health-tracking.desktop
```

### 局域网IP动态变化时

使用配置好的域名访问：

**Windows**：
```batch
@echo off
start chrome.exe http://health-server.local:5000
```

**macOS/Linux**：
```bash
#!/bin/bash
firefox http://health-server.local:5000
```

将脚本放入启动文件夹即可。

**详细配置方法**：详见 [DYNAMIC_IP_SOLUTION.md](./DYNAMIC_IP_SOLUTION.md)

---

详细配置请参考：
- [SYSTEM_SETUP.md](./SYSTEM_SETUP.md) - 完整系统配置指南
- [DYNAMIC_IP_SOLUTION.md](./DYNAMIC_IP_SOLUTION.md) - 局域网动态IP解决方案
