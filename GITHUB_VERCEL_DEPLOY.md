# 🚀 GitHub + Vercel 部署操作指南

## ✅ 当前状态检查

✅ Git 仓库已初始化
✅ 代码已提交到本地仓库
✅ 最新提交：docs: 添加详细的部署指南和快速部署脚本

## 📋 接下来的步骤

### 第一步：在 GitHub 创建仓库（2分钟）

1. **访问 GitHub**
   - 打开浏览器，访问：https://github.com/new

2. **填写仓库信息**
   - **Repository name**: 输入仓库名称（建议：`student-health-system`）
   - **Description**: 输入描述（可选）
   - **Public/Private**: 选择 Public（公开）或 Private（私有）
   - ⚠️ **重要**：不要勾选以下选项：
     - [ ] Add a README file（不要勾选）
     - [ ] Add .gitignore（不要勾选）
     - [ ] Choose a license（不要勾选）

3. **创建仓库**
   - 点击 "Create repository" 按钮

4. **复制仓库地址**
   - 创建后，会显示仓库地址
   - 复制 HTTPS 地址（类似：`https://github.com/你的用户名/student-health-system.git`）

---

### 第二步：连接 GitHub 仓库并推送代码（1分钟）

**⚠️ 请先在 GitHub 创建仓库，然后执行以下命令：**

#### 1. 添加远程仓库（替换为你的仓库地址）

```bash
git remote add origin https://github.com/你的用户名/student-health-system.git
```

**示例：**
```bash
git remote add origin https://github.com/zhangsan/student-health-system.git
```

#### 2. 推送代码到 GitHub

```bash
git branch -M main
git push -u origin main
```

如果提示输入 GitHub 用户名和密码：
- **用户名**：输入你的 GitHub 用户名
- **密码**：输入你的 GitHub Personal Access Token（不是登录密码）

---

### 第三步：在 Vercel 部署（3分钟）

#### 1. 访问 Vercel

- 打开浏览器，访问：https://vercel.com

#### 2. 登录 Vercel

- 点击 "Login"
- 选择 "Continue with GitHub"
- 授权 Vercel 访问你的 GitHub 账号

#### 3. 创建新项目

- 点击 "Add New..." → "Project"
- 在 "Your GitHub Repositories" 中，找到你的 `student-health-system` 仓库
- 点击 "Import" 按钮

#### 4. 配置项目设置

Vercel 会自动检测 Next.js 项目，大部分配置都会自动填充：

| 配置项 | 值 | 说明 |
|--------|-----|------|
| Project Name | `student-health-system` | 项目名称，可以自定义 |
| Framework Preset | Next.js | 自动检测 |
| Root Directory | `./` | 默认 |
| Build Command | `pnpm run build` | 自动检测 |
| Output Directory | `.next` | 自动检测 |
| Install Command | `pnpm install` | 自动检测 |

⚠️ **重要**：确认 "Install Command" 是 `pnpm install`（不是 npm install）

#### 5. 环境变量配置

本项目**不需要**额外配置环境变量，可以直接点击 "Deploy" 按钮。

#### 6. 开始部署

- 点击 "Deploy" 按钮
- 等待 2-3 分钟
- 你会看到构建进度：
  - Installing dependencies
  - Building the project
  - Deploying to Edge Network

#### 7. 部署完成

部署成功后，你会看到：
- ✅ "Congratulations!" 消息
- 🌐 一个访问地址，例如：`https://student-health-system.vercel.app`
- 📊 部署统计信息

---

### 第四步：测试网站（1分钟）

#### 1. 访问网站

点击 Vercel 提供的访问地址

#### 2. 使用测试账号登录

**校医账号：**
- 用户名: `admin`
- 密码: `admin123`

**班主任账号：**
- 用户名: `zhanglaoshi`
- 密码: `123456`

#### 3. 测试功能

- ✅ 登录功能
- ✅ 查看系统概览
- ✅ 查看晨午晚检记录
- ✅ 批量填充功能
- ✅ 数据查询功能
- ✅ 导出功能

---

### 第五步：后续更新（自动）

以后当你修改代码后，只需要：

```bash
# 提交更改
git add .
git commit -m "Update feature"

# 推送到 GitHub
git push
```

Vercel 会**自动**检测到更改并重新部署，无需手动操作！

---

## 🆘 常见问题

### Q1: 推送时提示 "Authentication failed"

**A**: 你需要使用 GitHub Personal Access Token：

1. 访问 https://github.com/settings/tokens
2. 点击 "Generate new token" → "Generate new token (classic)"
3. 设置过期时间和权限（至少选择 `repo`）
4. 生成后复制 token
5. 推送时，密码输入框中粘贴 token（不是 GitHub 密码）

### Q2: Vercel 构建失败

**A**: 检查以下几点：
1. 确认 "Install Command" 是 `pnpm install`
2. 查看构建日志，找到错误信息
3. 确认所有依赖都正确安装

### Q3: 如何查看部署日志？

**A**:
1. 访问 Vercel Dashboard
2. 进入你的项目
3. 点击 "Deployments"
4. 点击任意一次部署记录
5. 查看构建和部署日志

### Q4: 如何配置自定义域名？

**A**:
1. 进入 Vercel 项目
2. 点击 "Settings" → "Domains"
3. 点击 "Add" 按钮
4. 输入你的域名
5. 按照提示配置 DNS 记录

### Q5: 部署后网站无法访问？

**A**:
1. 检查 Vercel 部署状态是否为 "Ready"
2. 查看部署日志，确认没有错误
3. 等待几分钟，有时 CDN 更新需要时间
4. 尝试清除浏览器缓存

---

## 📊 部署检查清单

完成以下项目，确保部署成功：

- [ ] GitHub 仓库已创建
- [ ] 代码已推送到 GitHub
- [ ] Vercel 账号已登录
- [ ] 项目已导入到 Vercel
- [ ] 构建配置正确
- [ ] 部署成功完成
- [ ] 网站可以正常访问
- [ ] 登录功能正常
- [ ] 主要功能可以正常使用

---

## 🎉 部署成功！

恭喜你！你的学生健康管理系统已经部署到互联网上，任何人都可以通过 Vercel 提供的网址访问。

**下一步：**
1. 通知相关人员访问网址
2. 使用真实数据测试
3. 根据使用反馈进行优化
4. 定期更新和维护

---

**祝你部署顺利！如有问题，请查看常见问题部分或联系技术支持。** 🚀
