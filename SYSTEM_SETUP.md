# 学生健康信息管理系统 - 完整配置指南

## 系统概述

本系统是基于 Next.js 16 的学生健康信息管理系统，提供以下核心功能：

- **学生管理**：学生信息录入、编辑、删除
- **晨午晚检记录**：每日健康状态记录
- **自动填充**：定时任务自动填充检测记录
- **数据导入导出**：Excel批量导入/导出
- **用户管理**：用户权限管理（校医、班主任）
- **班级管理**：班级信息管理

---

## 系统要求

- **操作系统**：Linux、macOS、Windows
- **Node.js**：20.x 或更高版本
- **数据库**：PostgreSQL 14+
- **浏览器**：现代浏览器（Chrome、Firefox、Safari、Edge）

---

## 快速开始

### 1. 安装依赖

```bash
cd /workspace/projects
pnpm install
```

### 2. 配置数据库

创建 `.env` 文件（或使用系统提供的环境变量）：

```env
# 数据库配置
DATABASE_URL="postgresql://user:password@localhost:5432/health_tracking"

# 应用配置
NEXT_PUBLIC_APP_URL="http://localhost:5000"
NODE_ENV="development"
```

### 3. 初始化数据库

```bash
# 创建数据库表
pnpm exec drizzle-kit push

# （可选）导入示例数据
# 详细数据导入见"数据管理"章节
```

### 4. 启动服务

**开发环境**：
```bash
./scripts/dev-with-init.sh
```

**生产环境**：
```bash
./scripts/start-with-init.sh
```

### 5. 访问系统

打开浏览器访问：http://localhost:5000

**默认管理员账号**：
- 用户名：`admin`
- 密码：`admin123`

⚠️ **首次登录后请立即修改密码！**

---

## 核心功能配置

### 自动填充功能

自动填充功能允许系统在指定时间自动为指定班级填充检测记录。

#### 配置步骤

1. **登录系统**（使用校医账号）
2. **导航到"自动填充"页面**
3. **点击"创建规则"**
4. **填写规则信息**：
   - 班级：选择要自动填充的班级
   - 填充日期：选择自动填充的日期
   - 填充时间：设置自动填充执行时间
   - 健康状态：默认填充的健康状态（正常/异常/事假）
   - 体温：默认体温值
   - 启用规则：是否启用此规则
5. **保存规则**

#### 工作原理

- 系统每分钟检查一次是否有规则需要执行
- 规则执行时，会创建对应班级所有学生的健康记录
- 自动填充的记录会标记 `isAutoFill: true`，可识别区分

#### 注意事项

- 规则执行时系统必须正常运行
- 自动填充仅创建记录，不会覆盖手动填写的记录
- 建议为重要规则创建多个备用时间点

---

### 用户权限管理

系统支持三种角色：

#### 校医（Admin）
- 管理所有班级和学生
- 查看所有健康记录
- 创建自动填充规则
- 管理用户账号
- 数据导入导出

#### 班主任（ClassTeacher）
- 管理本班级学生
- 查看和编辑本班级健康记录
- 仅能看到本班级数据

#### 普通用户
- 查看分配的数据
- 根据权限编辑记录

#### 创建班主任账号

1. 使用管理员账号登录
2. 进入"用户管理"页面
3. 点击"添加用户"
4. 填写用户信息：
   - 用户名：唯一标识
   - 密码：登录密码
   - 姓名：真实姓名
   - 角色：选择"班主任"
   - 班级：选择管理的班级
5. 保存

---

### 班级管理

#### 创建班级

1. 进入"班级管理"页面
2. 点击"添加班级"
3. 填写班级信息：
   - 班级名称：如"高一(1)班"
   - 年级：选择年级
   - 班主任：可选分配班主任
4. 保存

#### 关联班主任

- 创建班级时直接选择班主任
- 或在"用户管理"中编辑班主任信息，分配班级

---

### 学生管理

#### 添加学生

**单个添加**：
1. 进入"学生管理"页面
2. 点击"添加学生"
3. 填写学生信息：
   - 学号：唯一标识
   - 姓名：学生姓名
   - 班级：选择班级
   - 性别：性别
   - 出生日期：生日
4. 保存

**批量导入**：
1. 下载Excel模板
2. 填写学生信息
3. 上传Excel文件
4. 系统自动导入数据

#### 导出学生信息

1. 进入"学生管理"页面
2. 点击"导出Excel"
3. 选择导出范围（全部/当前页）
4. 下载Excel文件

---

### 健康记录管理

#### 晨午晚检

系统支持三种检测类型：
- 晨检：早上检测
- 午检：中午检测
- 晚检：晚上检测

#### 记录健康状态

1. 进入"晨午晚检"页面
2. 选择日期和检测类型
3. 填写学生健康信息：
   - 健康状态：正常/异常/事假
   - 体温：体温值（℃）
   - 备注：异常情况说明
4. 保存

#### 查看历史记录

1. 进入"健康记录"页面
2. 筛选条件：
   - 日期范围
   - 班级
   - 健康状态
3. 查看记录列表
4. 支持导出Excel

#### 修改记录权限

- 用户只能修改1个月以内的记录
- 超过1个月的记录只能查看，不能编辑

---

## 局域网配置

### 固定IP访问

如果服务器和客户端在同一局域网：

1. **查看服务器IP**：
   ```bash
   # Linux/Mac
   hostname -I
   
   # Windows
   ipconfig
   ```

2. **客户端访问**：
   ```
   http://服务器IP:5000
   ```
   例如：`http://192.168.1.100:5000`

### 动态IP访问

如果服务器IP会自动变化（DHCP），使用以下方法：

**方法1：使用发现脚本**
```bash
# Windows
scripts\find-server.bat

# Linux/Mac
./scripts/find-server.sh
```

**方法2：配置hosts文件**
```bash
# Windows（右键以管理员身份运行）
scripts\setup-hosts.bat

# Linux/Mac
sudo nano /etc/hosts
# 添加：192.168.1.100    health-server.local
```

详细配置方法：详见 [DYNAMIC_IP_SOLUTION.md](./DYNAMIC_IP_SOLUTION.md)

---

## 电脑开机自动打开网页

### Windows

**使用固定IP**：
1. 创建快捷方式，目标为：
   ```
   chrome.exe http://192.168.1.100:5000
   ```
2. 按 `Win+R`，输入 `shell:startup`
3. 粘贴快捷方式

**使用hosts域名**：
1. 使用 `setup-hosts.bat` 生成的快捷脚本
2. 移动到启动文件夹：
   ```bash
   move open-health-system.bat "%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup\"
   ```

### macOS

系统设置 → 通用 → 登录项 → 添加浏览器，参数为：
```
--new-window http://192.168.1.100:5000
```

### Linux

创建自动启动文件：
```bash
nano ~/.config/autostart/health-tracking.desktop
```

内容：
```ini
[Desktop Entry]
Type=Application
Name=Health Tracking System
Exec=firefox http://192.168.1.100:5000
Hidden=false
NoDisplay=false
X-GNOME-Autostart-enabled=true
```

---

## 数据管理

### 数据备份

**数据库备份**：
```bash
# 备份数据库
pg_dump -U username -d health_tracking > backup_$(date +%Y%m%d).sql

# 恢复数据库
psql -U username -d health_tracking < backup_20240101.sql
```

### 数据导入导出

**导出数据**：
- 学生信息：Excel格式
- 健康记录：Excel格式
- 按条件筛选导出

**导入数据**：
- 使用模板格式Excel
- 批量导入学生
- 自动验证数据格式

---

## 系统监控

### 日志查看

**开发环境**：
```bash
tail -f /app/work/logs/bypass/dev.log
```

**生产环境**：
```bash
tail -f /app/work/logs/bypass/app.log
```

### 健康检查

```bash
# 检查服务状态
curl http://localhost:5000/api/_health/init

# 检查端口
curl -I http://localhost:5000
```

### 性能监控

- 使用浏览器开发者工具查看网络请求
- 检查数据库连接池状态
- 监控定时任务执行情况

---

## 常见问题

### Q1：自动填充不执行

**原因**：
- 服务未启动
- 定时任务未初始化
- 规则未启用

**解决**：
```bash
# 1. 确认服务运行
curl -I http://localhost:5000

# 2. 检查日志
tail -f /app/work/logs/bypass/app.log

# 3. 使用带初始化的启动脚本
./scripts/dev-with-init.sh
```

### Q2：无法访问系统

**原因**：
- 服务未启动
- 端口被占用
- 防火墙阻止

**解决**：
```bash
# 检查端口
ss -tuln | grep 5000  # Linux
netstat -an | findstr 5000  # Windows

# 重启服务
./scripts/dev-with-init.sh

# 检查防火墙
sudo ufw status  # Linux
# Windows防火墙设置 → 允许端口5000
```

### Q3：数据库连接失败

**原因**：
- 数据库未启动
- 连接配置错误
- 权限不足

**解决**：
```bash
# 检查数据库状态
sudo systemctl status postgresql  # Linux

# 测试连接
psql -U username -d health_tracking

# 检查.env配置
DATABASE_URL="postgresql://user:password@host:port/dbname"
```

### Q4：权限错误

**原因**：
- Token过期
- 权限不足
- Cookie丢失

**解决**：
- 重新登录
- 检查用户角色
- 清除浏览器Cookie

---

## 技术架构

### 前端技术栈

- **框架**：Next.js 16 (App Router)
- **UI库**：shadcn/ui (Radix UI)
- **样式**：Tailwind CSS 4
- **状态管理**：Zustand
- **表单**：React Hook Form + Zod

### 后端技术栈

- **API路由**：Next.js API Routes
- **数据库ORM**：Drizzle ORM
- **定时任务**：node-cron
- **认证**：Cookie-based Session

### 数据库设计

核心表结构：
- `users`：用户表
- `classes`：班级表
- `students`：学生表
- `health_records`：健康记录表
- `auto_fill_rules`：自动填充规则表

---

## 安全建议

1. **修改默认密码**：首次登录后立即修改
2. **定期备份数据**：每日自动备份数据库
3. **使用HTTPS**：生产环境配置SSL证书
4. **限制访问IP**：配置防火墙规则
5. **更新依赖**：定期更新依赖包
6. **日志审计**：定期检查系统日志

---

## 更新日志

### v1.0.0 (当前版本)

- ✅ 学生管理
- ✅ 晨午晚检记录
- ✅ 自动填充功能
- ✅ 数据导入导出
- ✅ 用户权限管理
- ✅ 班级管理
- ✅ 局域网自动发现
- ✅ hosts文件配置工具

---

## 联系支持

如需技术支持或反馈问题，请联系系统管理员。

---

**文档版本**：1.0.0
**最后更新**：2025年
