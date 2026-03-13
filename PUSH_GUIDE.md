# 🚀 推送代码到 GitHub - 详细操作指南

## 📋 前置要求

- ✅ 已创建 GitHub Personal Access Token
- ✅ Token 有 `repo` 权限
- ✅ 代码已准备好

## 🎯 方法选择

### 方法一：使用推送脚本（推荐）

#### 1. 运行推送脚本

```bash
bash push.sh
```

#### 2. 输入凭据

当提示输入时：

```
Username for 'https://github.com': 
Password for 'https://hangtianxiaoxue@github.com': 
```

**输入：**

- **Username**: `hangtianxiaoxue`
- **Password**: 粘贴你的 Personal Access Token

⚠️ **重要**：密码输入时不会显示任何字符，这是正常的！

#### 3. 等待推送完成

成功后会看到：

```
Enumerating objects: 100, done.
...
To https://github.com/hangtianxiaoxue/student-health-system.git
 * [new branch]      main -> main
```

---

### 方法二：使用 Git 凭据存储

#### 1. 配置 Git 凭据存储

```bash
git config --global credential.helper store
```

#### 2. 手动推送

```bash
git push -u origin main
```

#### 3. 输入凭据

当提示输入时：

- **Username**: `hangtianxiaoxue`
- **Password**: 粘贴你的 Personal Access Token

#### 4. 保存凭据

Git 会自动保存凭据，以后推送无需再次输入。

---

### 方法三：使用 SSH（最安全）

#### 1. 检查是否有 SSH 密钥

```bash
ls -la ~/.ssh/id_*.pub
```

#### 2. 生成 SSH 密钥（如果没有）

```bash
ssh-keygen -t ed25519 -C "hangtianxiaoxue@github.com"
```

#### 3. 添加 SSH 密钥到 GitHub

```bash
# 复制公钥
cat ~/.ssh/id_ed25519.pub
```

然后：
1. 访问 https://github.com/settings/keys
2. 点击 "New SSH key"
3. 粘贴公钥内容
4. 点击 "Add SSH key"

#### 4. 测试 SSH 连接

```bash
ssh -T git@github.com
```

#### 5. 修改远程仓库为 SSH

```bash
git remote set-url origin git@github.com:hangtianxiaoxue/student-health-system.git
```

#### 6. 推送代码

```bash
git push -u origin main
```

---

### 方法四：使用 GitHub Desktop（最简单）

#### 1. 安装 GitHub Desktop

访问：https://desktop.github.com/

#### 2. 克隆或添加仓库

1. 打开 GitHub Desktop
2. 点击 "File" → "Add Local Repository"
3. 选择项目目录：`/workspace/projects`
4. 点击 "Add Repository"

#### 3. 推送代码

1. 点击工具栏上的 "Publish repository" 按钮
2. 或者：点击 "Branch" → "Publish branch"

---

## 🔍 常见问题

### Q1: 输入密码后一直报错

**A**: 检查以下几点：
1. Token 是否正确复制（包含 `ghp_` 前缀）
2. Token 是否已过期
3. Token 是否有 `repo` 权限
4. 用户名是否正确：`hangtianxiaoxue`

### Q2: fatal: remote origin already exists

**A**: 执行以下命令：

```bash
git remote set-url origin https://github.com/hangtianxiaoxue/student-health-system.git
git push -u origin main
```

### Q3: Authentication failed

**A**:
1. 重新生成 Token（可能已失效）
2. 确认 Token 格式正确（没有多余空格或换行）
3. 尝试使用方法三（SSH）

### Q4: fatal: could not read Username

**A**: 这是正常现象，Git 需要交互式输入。使用以下方法之一：
- 使用推送脚本（方法一）
- 使用 Git 凭据存储（方法二）
- 使用 SSH（方法三）
- 使用 GitHub Desktop（方法四）

---

## ✅ 推送成功后的步骤

### 1. 验证代码已上传

访问：https://github.com/hangtianxiaoxue/student-health-system

检查：
- ✅ 所有文件都已上传
- ✅ 最新提交显示正确
- ✅ README.md 显示正确

### 2. 部署到 Vercel

#### 步骤 1：访问 Vercel

打开浏览器，访问：https://vercel.com

#### 步骤 2：登录

- 点击 "Login"
- 选择 "Continue with GitHub"
- 授权 Vercel 访问你的 GitHub 账号

#### 步骤 3：导入项目

- 点击 "Add New..." → "Project"
- 找到 `hangtianxiaoxue/student-health-system` 仓库
- 点击 "Import"

#### 步骤 4：配置项目

Vercel 会自动检测 Next.js，配置如下：

| 配置项 | 值 |
|--------|-----|
| Project Name | `student-health-system` |
| Framework | Next.js |
| Build Command | `pnpm run build` |
| Output Directory | `.next` |
| Install Command | `pnpm install` |

⚠️ **重要**：确认 "Install Command" 是 `pnpm install`

#### 步骤 5：环境变量

本项目无需额外配置环境变量，直接点击 "Deploy"

#### 步骤 6：部署

- 点击 "Deploy" 按钮
- 等待 2-3 分钟
- 查看构建进度

#### 步骤 7：完成

部署成功后会显示：
- ✅ 访问地址：`https://student-health-system.vercel.app`
- 📊 部署统计信息

---

## 🧪 测试部署

### 1. 访问网站

打开浏览器，访问：`https://student-health-system.vercel.app`

### 2. 测试登录

**校医账号：**
- 用户名: `admin`
- 密码: `admin123`

**班主任账号：**
- 用户名: `zhanglaoshi`
- 密码: `123456`

### 3. 测试功能

- ✅ 系统概览
- ✅ 晨午晚检记录
- ✅ 批量填充
- ✅ 数据查询
- ✅ 导出功能

---

## 🔄 后续更新

### 自动部署

配置完成后，每次推送代码到 GitHub，Vercel 会自动重新部署！

### 更新流程

```bash
# 1. 修改代码
# 2. 提交更改
git add .
git commit -m "Update feature"

# 3. 推送到 GitHub
git push

# 4. Vercel 自动部署（无需手动操作）
```

---

## 📞 需要帮助？

如果在部署过程中遇到问题：

1. **推送问题**：查看本文档的"常见问题"部分
2. **Vercel 构建失败**：查看 Vercel 部署日志
3. **网站无法访问**：等待几分钟，CDN 更新需要时间

---

**祝你部署成功！** 🎉
