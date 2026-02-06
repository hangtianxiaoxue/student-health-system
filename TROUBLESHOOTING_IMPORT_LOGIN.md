# 导入数据"请先登录"问题诊断指南

## 问题描述

在预览中导入数据时显示：**"操作失败请先登录"**

## 问题原因分析

导入接口有session验证，如果用户未登录或cookie未正确传递，会返回401错误。

## 诊断步骤

### 1. 确认是否已登录

**方法一**：检查浏览器开发者工具
1. 打开浏览器开发者工具（F12）
2. 切换到 "Application" 或 "存储" 标签
3. 查看 Cookies，确认是否有 `session` cookie

**方法二**：检查页面URL
- 如果URL是 `http://localhost:5000/login`，说明未登录
- 如果URL是 `http://localhost:5000/dashboard/import`，说明已登录

### 2. 使用测试账号登录

如果未登录，请使用以下测试账号登录：

| 角色 | 用户名 | 密码 | 说明 |
|------|--------|------|------|
| 校医 | test_doctor | 123456 | 可导入所有班级数据 |
| 班主任 | test_teacher | 123456 | 可导入本班数据 |

### 3. 查看服务器日志

导入接口已添加详细日志，可通过以下方式查看：

```bash
# 查看日志文件
tail -f /app/work/logs/bypass/app.log

# 或
tail -f /app/work/logs/bypass/dev.log
```

日志会显示：
- `Import students - All cookies:` - 所有接收到的cookies
- `Import students - Session cookie value:` - session cookie的值
- `Import students - User:` - 解析后的用户信息
- `Import students - No session found` - 如果没有找到session

### 4. 检查cookie设置

登录成功后，检查以下内容：

**登录响应头**（在开发者工具的 Network 标签查看）：
```
set-cookie: session=<base64编码的数据>; Path=/; HttpOnly; Max-Age=86400; SameSite=lax
```

**Cookie存储**（在 Application 标签查看）：
- Name: `session`
- Value: base64编码的字符串
- Domain: `localhost`
- Path: `/`
- HttpOnly: ✅
- SameSite: `lax`

## 常见问题及解决方案

### 问题1：登录后cookie未设置

**症状**：登录成功，但没有session cookie

**原因**：浏览器cookie被禁用或阻止

**解决方案**：
1. 检查浏览器cookie设置，确保允许cookie
2. 尝试使用无痕模式重新登录
3. 清除浏览器缓存和cookie后重试

### 问题2：页面刷新后登录状态丢失

**症状**：登录成功后，刷新页面需要重新登录

**原因**：Zustand store的持久化失效

**解决方案**：
1. 清除浏览器localStorage和sessionStorage
2. 重新登录
3. 检查浏览器控制台是否有错误

### 问题3：上传文件时提示"请先登录"

**症状**：可以访问导入页面，但上传文件时提示未登录

**原因**：Cookie未正确发送到服务器

**解决方案**：
1. 确认浏览器没有阻止第三方cookie
2. 检查网络请求中是否包含Cookie头
3. 查看服务器日志，确认cookie是否收到

## 快速修复步骤

### 如果测试账号不存在

```bash
# 创建测试账号
curl -X POST http://localhost:5000/api/dev/create-test-accounts
```

### 如果数据库为空

```bash
# 创建测试数据
curl -X POST http://localhost:5000/api/dev/create-test-data

# 创建测试健康记录
curl -X POST http://localhost:5000/api/dev/create-test-records -H "Content-Type: application/json" -d '{"count":20}'
```

### 如果需要重置

```bash
# 清空所有数据
curl -X POST http://localhost:5000/api/dev/clean-all-data -H "Content-Type: application/json" -d '{"confirm":"DELETE_ALL_DATA"}'
```

## 开发调试

### 1. 检查session解析

查看浏览器localStorage中的 `health-tracker-storage`：
```javascript
// 在浏览器控制台执行
JSON.parse(localStorage.getItem('health-tracker-storage'))
```

应该包含：
```json
{
  "state": {
    "user": {
      "id": "...",
      "username": "...",
      "role": "...",
      "name": "..."
    },
    "isAuthenticated": true
  }
}
```

### 2. 手动验证session

在浏览器控制台执行：
```javascript
// 发送请求验证登录状态
fetch('/api/auth/me', { credentials: 'include' })
  .then(r => r.json())
  .then(d => console.log(d))
```

应该返回：
```json
{
  "success": true,
  "user": { ... }
}
```

### 3. 测试导入接口

在浏览器控制台执行：
```javascript
// 模拟导入请求
fetch('/api/import/students', {
  method: 'POST',
  credentials: 'include',
  // ... 添加文件数据
})
```

## 预防措施

1. **始终在登录后再访问功能页面**
   - 使用登录页面的"登录"按钮，而不是直接输入URL

2. **定期检查登录状态**
   - 在关键操作前调用 `/api/auth/me` 验证登录状态

3. **使用开发工具监控网络请求**
   - 确认每个请求都包含正确的cookie

## 联系支持

如果以上步骤都无法解决问题，请提供以下信息：
1. 浏览器类型和版本
2. 控制台的完整错误日志
3. 服务器日志（`tail -50 /app/work/logs/bypass/app.log`）
4. 浏览器开发者工具中的请求和响应头
