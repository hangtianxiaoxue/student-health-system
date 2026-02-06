# Cookie问题紧急修复和诊断指南

## 当前状态

**问题：** 登录成功后，概览页面提示"请先登录"

**根本原因：** 服务器未接收到Cookie（日志显示 `getSession - From request.cookies: Not found`）

## 紧急诊断步骤

### 步骤1：访问诊断工具

访问：`http://localhost:5000/debug/cookie`

### 步骤2：执行测试（按顺序）

1. **检查Cookie支持**
   - 点击"检查Cookie支持"按钮
   - 确认浏览器Cookie是否启用

2. **测试设置Cookie**（新增，最简单的测试）
   - 点击"测试设置Cookie"按钮
   - 查看日志确认Cookie是否设置成功
   - 这是最直接的Cookie设置测试

3. **测试登录**
   - 使用测试账号：`test_doctor` / `123456`
   - 查看登录响应

4. **检查登录状态**
   - 点击"检查登录状态"按钮
   - 验证Session是否正确保存

5. **测试概览API**
   - 点击"测试概览API"按钮
   - 查看是否成功获取数据

6. **测试Headers**（新增）
   - 点击"测试Headers和Cookie"按钮
   - 查看请求头和Cookie传输详情

### 步骤3：根据日志判断问题

#### 场景A：Cookie设置失败

**日志显示：**
```
Session Cookie设置: ❌ 失败
更新后Cookie: (空)
```

**解决方案：**
1. **启用浏览器Cookie**
   - 夸克浏览器：设置 → 隐私 → Cookie → 允许所有Cookie
   - Chrome：chrome://settings/content/cookies
   - Firefox：about:preferences#privacy

2. **清除浏览器限制**
   - 禁用隐私保护插件
   - 关闭无痕模式
   - 添加网站到白名单

3. **使用其他浏览器**
   - Chrome / Edge / Firefox

#### 场景B：Cookie设置成功但未发送

**日志显示：**
```
Session Cookie设置: ✅ 成功
收到Cookies数量: 0
Session Cookie存在: ❌
```

**解决方案：**
1. **检查浏览器设置**
   - 确认"阻止第三方Cookie"未勾选
   - 确认"发送不安全的站点Cookie"已启用

2. **检查网络环境**
   - 关闭VPN/代理
   - 使用本地网络

3. **清除Cookie后重试**
   - 清除浏览器Cookie
   - 重新登录

#### 场景C：Cookie正常工作

**日志显示：**
```
Session Cookie设置: ✅ 成功
收到Cookies数量: 1+
Session Cookie存在: ✅
```

**结果：** Cookie正常工作，概览页面应该可以正常显示数据

## 技术详情

### 已添加的诊断功能

1. **/api/debug/set-cookie** - 直接测试Cookie设置
   - 绕过登录流程
   - 使用两种方式设置Cookie
   - 简化测试过程

2. **/api/debug/headers** - 检查请求头
   - 显示所有HTTP头
   - 显示所有Cookie
   - 显示Cookie header

3. **增强的登录API日志**
   - 记录Session用户信息
   - 记录Cookie编码长度
   - 确认Cookie设置成功

### Cookie设置方式

服务器使用两种方式设置Cookie：

1. **NextResponse.cookies.set()**
   ```typescript
   response.cookies.set('session', encodedData, {
     httpOnly: true,
     secure: false,
     sameSite: 'lax',
     maxAge: 86400,
     path: '/',
   });
   ```

2. **Set-Cookie Header**
   ```typescript
   response.headers.append(
     'Set-Cookie',
     `session=${encodedData}; Path=/; HttpOnly; SameSite=Lax; Max-Age=86400`
   );
   ```

### Session机制

- **Cookie名称**: `session`
- **存储格式**: Base64编码的JSON
- **内容**: 用户信息（id, username, role, name, phone, classId）
- **有效期**: 24小时
- **属性**: httpOnly, sameSite=lax, secure=false

## 常见浏览器设置问题

### 夸克浏览器

1. **Cookie被禁用**
   - 设置 → 隐私 → Cookie → 允许所有Cookie

2. **第三方Cookie被阻止**
   - 设置 → 隐私 → Cookie → 允许第三方Cookie
   - 或添加例外：`http://localhost:5000`

3. **隐私模式**
   - 退出无痕模式
   - 或允许无痕模式下使用Cookie

### Chrome浏览器

1. **Cookie设置**
   - chrome://settings/content/cookies
   - 选择"允许所有Cookie"

2. **隐身模式**
   - 隐身模式下Cookie不会被保存
   - 使用普通窗口

3. **扩展插件**
   - 禁用Cookie管理插件
   - 禁用隐私保护插件

### Firefox浏览器

1. **Cookie设置**
   - about:preferences#privacy
   - "Cookie和网站数据" → "标准"

2. **严格模式**
   - 避免"严格"模式
   - 使用"标准"模式

## 开发者调试

### 查看服务器日志

```bash
# 实时日志
tail -f /app/work/logs/bypass/app.log

# 搜索Session相关
grep "session" /app/work/logs/bypass/app.log

# 搜索错误
grep -i "error" /app/work/logs/bypass/app.log
```

### 测试API

```bash
# 1. 测试设置Cookie
curl -X POST http://localhost:5000/api/debug/set-cookie \
  -H "Content-Type: application/json" \
  -d '{"username":"test","role":"doctor"}' \
  -v 2>&1 | grep -i "set-cookie"

# 2. 测试检查登录状态
curl http://localhost:5000/api/auth/check \
  -H "Cookie: session=your_cookie_value" \
  -v

# 3. 测试概览API
curl http://localhost:5000/api/overview \
  -H "Cookie: session=your_cookie_value" \
  -v
```

### 浏览器控制台

```javascript
// 检查Cookie
console.log('Cookie启用:', navigator.cookieEnabled);
console.log('所有Cookie:', document.cookie);

// 手动设置测试Cookie
document.cookie = 'test=value; path=/; max-age=60';
console.log('测试Cookie:', document.cookie.includes('test'));

// 检查localStorage
console.log('LocalStorage:', !!window.localStorage);
```

## 测试账号

| 角色 | 用户名 | 密码 | 用途 |
|------|--------|------|------|
| 校医 | test_doctor | 123456 | 完整权限 |
| 班主任 | test_teacher | 123456 | 班级管理 |

## 下一步

1. **立即执行**：访问 `/debug/cookie` 诊断页面
2. **按顺序测试**：从"检查Cookie支持"开始
3. **查看日志**：根据日志输出判断问题
4. **应用解决方案**：根据场景应用对应的解决方案
5. **验证修复**：登录后访问概览页面确认

## 如果问题仍然存在

提供以下信息：

1. **诊断工具的完整日志输出**
2. **浏览器版本和类型**
3. **服务器日志**（最近的请求）
4. **浏览器控制台错误信息**

这些信息可以帮助快速定位和解决问题。

---

**最后更新：** 2026-02-06
**诊断工具版本：** v2.0
