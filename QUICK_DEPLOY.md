# 快速部署指南（3分钟完成）

## 🚀 最快部署方法（推荐）

### 前置要求
- 已有 GitHub 账号
- 本地安装了 Git

### 步骤

#### 1️⃣ 将代码推送到 GitHub（1分钟）

```bash
# 在项目根目录执行
cd /workspace/projects

# 初始化 Git
git init

# 添加所有文件
git add .

# 提交
git commit -m "Initial commit: Student Health Management System"

# 添加远程仓库（替换为你的仓库地址）
git remote add origin https://github.com/你的用户名/你的仓库名.git

# 推送
git branch -M main
git push -u origin main
```

#### 2️⃣ 在 Vercel 部署（2分钟）

1. **访问 Vercel**
   - 打开浏览器，访问：https://vercel.com
   - 使用 GitHub 账号登录

2. **创建新项目**
   - 点击 "Add New..." → "Project"
   - 选择你的 GitHub 仓库
   - 点击 "Import"

3. **配置项目**
   - **Project Name**: 输入项目名称（如 `student-health-system`）
   - **Framework**: Next.js（自动检测，无需修改）
   - **Build Command**: `pnpm run build`（自动检测，无需修改）
   - **Output Directory**: `.next`（自动检测，无需修改）

4. **环境变量**
   - 无需额外配置（本项目无需额外环境变量）

5. **部署**
   - 点击 "Deploy" 按钮
   - 等待 2-3 分钟

6. **完成**
   - 部署完成后，你会看到一个类似这样的网址：
     `https://student-health-system.vercel.app`
   - 点击即可访问！

## 📱 快速测试

部署完成后，使用以下账号登录测试：

**校医账号：**
- 用户名: `admin`
- 密码: `admin123`

**班主任账号：**
- 用户名: `zhanglaoshi`
- 密码: `123456`

## 🔄 如何更新网站？

每次修改代码后，只需执行：

```bash
git add .
git commit -m "Update website"
git push
```

Vercel 会自动检测到更改并重新部署！

## 💡 提示

- ✅ 部署是免费的，无需付费
- ✅ 支持 HTTPS，自动配置
- ✅ 全球 CDN 加速
- ✅ 自动备份，数据安全
- ✅ 实时监控，性能优秀

## 🆘 遇到问题？

查看详细文档：[DEPLOYMENT.md](./DEPLOYMENT.md)

---

**祝你部署成功！** 🎉
