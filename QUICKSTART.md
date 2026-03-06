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

打开浏览器访问：http://localhost:5000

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

### Windows

创建快捷方式：
- 路径：`shell:startup`（按 Win+R 输入）
- 目标：浏览器 + `http://服务器IP:5000`

### macOS

系统设置 → 通用 → 登录项 → 添加浏览器

### Linux

创建自动启动文件：
```bash
~/.config/autostart/health-tracking.desktop
```

---

详细配置请参考 [SYSTEM_SETUP.md](./SYSTEM_SETUP.md)
