# Cookie和登录问题诊断指南

## 问题现象

访问概览页面时出现错误：
```
Failed to load overview data: "请先登录"
```

## 可能原因

1. **浏览器禁用了Cookie**
2. **登录状态已过期**
3. **Session未正确设置**
4. **浏览器Cookie设置问题**

## 快速诊断

### 方法一：使用诊断工具（推荐）

访问诊断页面：`http://localhost:5000/debug/cookie`

按照页面上的步骤依次执行：

1. **检查Cookie支持**
   - 点击"检查Cookie支持"按钮
   - 查看日志输出，确认Cookie是否启用

2. **测试登录**
   - 使用测试账号登录：
     - 用户名：`test_doctor`
     - 密码：`123456`
   - 观察登录响应和Cookie设置情况

3. **检查登录状态**
   - 点击"检查登录状态"按钮
   - 确认Session是否正确保存

4. **测试概览API**
   - 点击"测试概览API"按钮
   - 查看API响应是否正常

### 方法二：浏览器控制台检查

按 `F12` 打开浏览器控制台，运行以下代码：

```javascript
// 1. 检查Cookie是否启用
console.log('Cookie启用:', navigator.cookieEnabled);

// 2. 查看当前Cookie
console.log('当前Cookie:', document.cookie);

// 3. 检查localStorage
try {
  localStorage.setItem('test', '1');
  localStorage.removeItem('test');
  console.log('LocalStorage: 可用');
} catch(e) {
  console.log('LocalStorage: 不可用');
}

// 4. 尝试设置测试Cookie
document.cookie = 'test_cookie=test_value; max-age=60';
setTimeout(() => {
  console.log('测试Cookie:', document.cookie.includes('test_cookie') ? '成功' : '失败');
}, 100);
```

## 解决方案

### 方案一：启用浏览器Cookie（推荐）

#### 夸克浏览器

1. 打开夸克浏览器设置
2. 找到"隐私设置"或"隐私与安全"
3. 找到"Cookie"或"Cookie和网站数据"
4. 选择"允许所有Cookie"
5. 添加网站例外：`http://localhost:5000`

#### Chrome/Edge浏览器

1. 打开设置：`chrome://settings/content/cookies`
2. 选择"允许所有Cookie"
3. 或添加网站例外：`http://localhost:5000`

#### Firefox浏览器

1. 打开设置：`about:preferences#privacy`
2. "Cookie和网站数据" → 选择"标准"
3. 添加例外：`http://localhost:5000`

### 方案二：清除并重新登录

1. **清除浏览器Cookie**
   - 打开浏览器设置
   - 找到"清除浏览数据"
   - 选择"Cookie和其他网站数据"
   - 清除数据

2. **重新登录**
   - 访问登录页面
   - 使用测试账号登录
   - 确认登录成功

### 方案三：检查浏览器插件

某些浏览器插件会阻止Cookie：

1. **隐私保护插件**：如 Ghostery、Privacy Badger
   - 临时禁用插件测试
   - 或添加网站到白名单

2. **广告拦截器**：如 Adblock Plus
   - 检查是否拦截了Cookie

3. **安全软件**：如杀毒软件的浏览器保护
   - 检查是否阻止了Cookie

### 方案四：使用其他浏览器测试

如果无法解决，可以尝试使用其他浏览器：

- Chrome / Edge
- Firefox
- Safari（Mac/iOS）
- 360浏览器

## 常见问题

### Q1: 诊断工具显示Cookie禁用怎么办？

**A:** 按照上述"方案一"启用浏览器Cookie。

### Q2: Cookie启用但仍提示"请先登录"？

**A:** 可能的原因：
1. Session已过期 → 重新登录
2. 浏览器缓存问题 → 清除Cookie后重新登录
3. 浏览器插件干扰 → 临时禁用插件

### Q3: 登录成功后立即提示未登录？

**A:** 检查以下几点：
1. 浏览器是否允许第三方Cookie
2. 是否有VPN或代理影响
3. 浏览器隐私设置是否过严格

### Q4: 在夸克浏览器中如何启用Cookie？

**A:** 详细步骤见上方"夸克浏览器"部分。找不到设置可以：
1. 在设置中搜索"Cookie"
2. 更新夸克浏览器到最新版本
3. 重置隐私设置

## 开发者调试

### 查看服务器日志

```bash
# 查看实时日志
tail -f /app/work/logs/bypass/app.log

# 或
tail -f /app/work/logs/bypass/dev.log
```

### 检查API响应

```bash
# 检查登录状态
curl -v http://localhost:5000/api/auth/check

# 检查概览API
curl -v http://localhost:5000/api/overview
```

### 测试账号

系统已创建以下测试账号：

| 角色 | 用户名 | 密码 | 说明 |
|------|--------|------|------|
| 校医 | test_doctor | 123456 | 拥有所有权限 |
| 班主任 | test_teacher | 123456 | 仅管理指定班级 |

## 技术说明

### Session机制

系统使用Cookie-based Session：
- **Cookie名称**: `session`
- **Cookie内容**: Base64编码的JSON（包含用户信息）
- **有效期**: 24小时
- **属性**: httpOnly, sameSite=lax, secure=false（开发环境）

### API认证流程

1. **登录**: POST `/api/auth/login`
   - 返回: 用户信息 + 设置Cookie

2. **验证**: 从Cookie中读取Session
   - 解析Base64获取用户信息
   - 验证用户有效性

3. **请求**: 所有API请求需携带Cookie
   - 前端使用 `credentials: 'include'`
   - 浏览器自动发送Cookie

### 浏览器要求

- ✅ 启用Cookie
- ✅ 允许第三方Cookie（可选，但推荐）
- ✅ 不使用无痕模式（或允许Cookie）
- ✅ 无隐私保护插件干扰

## 获取帮助

如果以上方案都无法解决问题：

1. 使用诊断工具生成完整日志
2. 截图保存日志输出
3. 查看浏览器控制台错误信息
4. 查看服务器日志（见上方"开发者调试"）

提供以上信息可以帮助快速定位问题。
