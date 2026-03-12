# 部署指南 - 免费部署到 Vercel

## 📋 前言

本指南将帮助你将学生健康信息管理系统部署到免费的 Vercel 服务器上。

**为什么选择 Vercel？**
- ✅ 完全免费（有 100GB 带宽/月）
- ✅ 对 Next.js 原生支持
- ✅ 自动 CI/CD
- ✅ 全球 CDN 加速
- ✅ 自动 HTTPS
- ✅ 无需配置，零代码部署
- ✅ 自定义域名支持

## 🚀 方法一：通过 Git 仓库部署（推荐）

### 步骤 1：将代码推送到 GitHub

1. **创建 GitHub 仓库**
   - 访问 https://github.com/new
   - 创建一个新的公开或私有仓库
   - 不要初始化 README（本地已有）

2. **初始化 Git 仓库**
   ```bash
   cd /workspace/projects
   git init
   ```

3. **添加文件到 Git**
   ```bash
   git add .
   ```

4. **提交更改**
   ```bash
   git commit -m "Initial commit: Student Health Management System"
   ```

5. **连接远程仓库**
   ```bash
   git remote add origin https://github.com/你的用户名/你的仓库名.git
   ```

6. **推送到 GitHub**
   ```bash
   git branch -M main
   git push -u origin main
   ```

### 步骤 2：在 Vercel 部署

1. **访问 Vercel**
   - 打开浏览器，访问 https://vercel.com
   - 使用 GitHub 账号登录

2. **创建新项目**
   - 点击 "Add New..." → "Project"
   - 选择你的 GitHub 仓库
   - 点击 "Import"

3. **配置项目**
   - **Project Name**: `student-health-system`（可以自定义）
   - **Framework Preset**: Next.js（自动检测）
   - **Root Directory**: `./`（默认）
   - **Build Command**: `pnpm run build`（默认）
   - **Output Directory**: `.next`（默认）

4. **环境变量配置**（重要！）
   
   点击 "Environment Variables"，添加以下变量：

   | 变量名 | 说明 | 值 |
   |--------|------|-----|
   | `NODE_ENV` | 运行环境 | `production` |

   > 注意：如果项目使用了数据库，需要添加数据库连接字符串等环境变量

5. **部署**
   - 点击 "Deploy" 按钮
   - 等待部署完成（约 2-3 分钟）

6. **获取访问地址**
   - 部署完成后，Vercel 会提供一个域名
   - 例如：`https://student-health-system.vercel.app`

## 🚀 方法二：通过 Vercel CLI 部署

### 步骤 1：安装 Vercel CLI

```bash
npm install -g vercel
```

### 步骤 2：登录 Vercel

```bash
vercel login
```

### 步骤 3：部署项目

```bash
cd /workspace/projects
vercel
```

按照提示操作：
- 连接到你的 Vercel 账号
- 选择项目设置
- 等待部署完成

### 步骤 4：生产环境部署

```bash
vercel --prod
```

## 🔧 方法三：通过 Vercel 模板部署

### 步骤 1：Fork 模板

如果我们将代码上传到一个模板仓库，你可以：

1. 访问模板仓库
2. 点击 "Fork" 按钮
3. 访问 https://vercel.com/new
4. 选择你 fork 的仓库
5. 直接部署

## 📊 部署后配置

### 1. 自定义域名（可选）

1. 在 Vercel 项目中，进入 "Settings" → "Domains"
2. 点击 "Add" 按钮
3. 输入你的域名（如 `health.yourdomain.com`）
4. 按照提示配置 DNS 记录

### 2. 监控和日志

访问 Vercel Dashboard：
- 查看部署日志
- 监控网站性能
- 查看访问统计

### 3. 自动部署

配置后，每次你推送代码到 GitHub，Vercel 会自动：
- 检测到更改
- 自动构建
- 自动部署

无需手动操作！

## 🆓 其他免费部署平台

### 1. Netlify

**优点**：
- 完全免费
- 支持自定义域名
- 部署速度快

**缺点**：
- 对 Next.js 支持不如 Vercel
- 某些高级功能需要付费

**部署步骤**：
1. 将代码推送到 GitHub
2. 访问 https://netlify.com
3. 点击 "Add new site" → "Import an existing project"
4. 选择你的 GitHub 仓库
5. 配置构建命令：`pnpm run build`
6. 配置发布目录：`.next`
7. 点击 "Deploy site"

### 2. Render

**优点**：
- 支持数据库
- 长时间运行的服务器
- 完全免费

**缺点**：
- 启动时间较长（免费版）
- 需要配置 Docker 或构建脚本

**部署步骤**：
1. 将代码推送到 GitHub
2. 访问 https://render.com
3. 点击 "New" → "Web Service"
4. 连接你的 GitHub 仓库
5. 配置构建命令：`pnpm run build`
6. 配置启动命令：`pnpm start`
7. 点击 "Create Web Service"

### 3. Railway

**优点**：
- 支持数据库
- 界面友好
- 完全免费

**缺点**：
- 免费额度有限（$5/月）
- 需要信用卡（不会扣费）

**部署步骤**：
1. 将代码推送到 GitHub
2. 访问 https://railway.app
3. 点击 "New Project" → "Deploy from GitHub repo"
4. 选择你的 GitHub 仓库
5. 配置构建命令
6. 配置启动命令
7. 点击 "Deploy"

## 📋 部署检查清单

在部署前，请确保：

- [ ] 所有代码已提交到 Git
- [ ] `package.json` 中的脚本正确
- [ ] 环境变量已配置（如果有）
- [ ] 数据库连接字符串已配置（如果有）
- [ ] 构建命令可以正常运行：`pnpm run build`
- [ ] 生产环境启动命令可以运行：`pnpm start`

## 🔍 常见问题

### Q1: 部署失败怎么办？

**A**: 检查以下几点：
1. 查看部署日志，找到错误信息
2. 确认 `package.json` 中的脚本正确
3. 确认所有依赖都已安装
4. 检查是否有语法错误

### Q2: 如何更新网站？

**A**: 
1. 修改代码
2. 提交到 Git：`git commit -am "Update"`
3. 推送到 GitHub：`git push`
4. Vercel 会自动部署

### Q3: 免费额度用完了怎么办？

**A**: 
- Vercel 免费额度：100GB 带宽/月
- 如果超出，可以升级到 Pro 计划（$20/月）
- 或选择其他免费平台

### Q4: 可以绑定自己的域名吗？

**A**: 可以！
1. 在 Vercel 项目中添加自定义域名
2. 配置 DNS 记录
3. 等待验证（通常几分钟）

### Q5: 数据库数据会丢失吗？

**A**: 不会！
- 数据库存储在单独的服务器
- Vercel 只托管前端应用
- 数据不会被部署影响

## 🎯 快速部署命令（一键部署）

如果你使用 Vercel CLI：

```bash
# 1. 安装 Vercel CLI
npm install -g vercel

# 2. 登录
vercel login

# 3. 部署
vercel

# 4. 生产环境部署
vercel --prod
```

## 📞 技术支持

- Vercel 文档：https://vercel.com/docs
- Next.js 文档：https://nextjs.org/docs
- 获取帮助：https://vercel.com/support

## 🎉 部署完成！

部署完成后，你会得到：
- ✅ 一个公网可访问的 URL
- ✅ 自动 HTTPS
- ✅ 全球 CDN 加速
- ✅ 自动 CI/CD
- ✅ 实时监控和日志

**示例网址**：`https://your-app-name.vercel.app`

---

**祝你部署成功！** 🚀
