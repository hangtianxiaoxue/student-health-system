# 校医批量填充和自动填充问题排查报告

## 问题描述
用户反馈校医身份下批量填充和自动填充功能不起作用。

## 排查过程

### 1. 前端权限检查
**位置**: `src/app/dashboard/records/page.tsx`

**发现**:
- 批量填充按钮的权限判断条件为 `user?.role === 'doctor'`
- 条件判断逻辑正确
- 按钮在校医身份下应该可见

**潜在问题**:
- `user` 信息可能未正确从 Zustand store 加载
- `user.role` 的值可能不是 `'doctor'`

### 2. 后端权限检查
**位置**: `src/app/api/health-records/bulk-fill/route.ts`

**发现**:
- 后端权限检查: `if (user.role !== 'doctor')`
- 检查逻辑正确
- 如果权限不足会返回明确的错误信息

**修改内容**:
添加了详细的调试日志：
```typescript
console.log('[批量填充] 用户信息:', {
  id: user.id,
  username: user.username,
  role: user.role,
  classId: user.classId,
});
```

### 3. 自动填充权限检查
**位置**: `src/app/dashboard/auto-fill/page.tsx`

**发现**:
- 页面标题栏有权限判断: `user?.role === 'doctor'`
- 条件判断逻辑正确
- 校医身份下应该能看到自动填充页面

**修改内容**:
添加了详细的调试日志：
```typescript
console.log('[自动填充页面] 当前用户:', {
  id: user.id,
  username: user.username,
  role: user.role,
});
```

### 4. 用户信息存储检查
**位置**: `src/store/app.ts`

**发现**:
- Zustand store 配置了 `persist` 中间件
- 配置了 `name: 'app-storage'`
- 配置了 `partialize` 选项，仅持久化 `user`, `isAuthenticated`, `notifications`
- **问题**: `storage` 属性未正确指定 `localStorage`

**修改内容**:
添加了 `storage: createJSONStorage(() => localStorage)`，确保用户信息持久化到 localStorage：
```typescript
persist(
  (set, get) => ({
    // ... state
  }),
  {
    name: 'app-storage',
    partialize: (state) => ({
      user: state.user,
      isAuthenticated: state.isAuthenticated,
      notifications: state.notifications,
    }),
    storage: createJSONStorage(() => localStorage), // 添加此行
  }
)
```

## 可能的原因

### 原因1: 用户信息未正确持久化
**现象**: 刷新页面后 `user` 信息丢失
**解决**: 添加 `storage: createJSONStorage(() => localStorage)` 确保 localStorage 持久化

### 原因2: 角色字段值不匹配
**现象**: `user.role` 的值不是 `'doctor'`
**检查点**:
- 检查数据库中用户角色的实际值
- 检查登录接口返回的 `user.role` 值
- 使用调试接口 `/api/debug/session` 查看当前会话信息

### 原因3: 前端路由导航问题
**现象**: 用户登录后没有正确跳转到 Dashboard
**检查点**:
- 检查登录页面的跳转逻辑
- 检查路由守卫是否正确重定向

### 原因4: Cookie 设置问题
**现象**: Session Cookie 未正确设置
**检查点**:
- 使用浏览器开发者工具检查 Cookie
- 检查 `session-id` cookie 是否存在
- 检查 cookie 的 `SameSite` 和 `HttpOnly` 属性

## 添加的调试功能

### 1. 调试接口
创建了两个调试接口用于排查问题：

#### `/api/debug/session`
检查当前会话和用户信息
```bash
curl -b cookies.txt http://localhost:5000/api/debug/session
```

#### `/api/debug/bulk-fill-test`
直接测试批量填充功能（绕过前端）
```bash
curl -X POST -H "Content-Type: application/json" \
  -d '{"date":"2026-03-06","checkType":"morning"}' \
  -b cookies.txt \
  http://localhost:5000/api/debug/bulk-fill-test
```

### 2. 前端调试信息显示
在晨午晚检页面顶部添加了调试信息面板（仅开发环境显示）：
- 用户 ID
- 用户名
- 角色
- 班级 ID
- 是否校医
- 是否班主任

### 3. 批量填充调试日志
在批量填充 API 中添加了详细的调试日志：
- 用户信息
- 查询到的学生数量
- 填充进度
- 错误信息

## 使用指南

### 如何排查问题

#### 步骤1: 检查用户信息
1. 以校医身份登录
2. 打开浏览器控制台
3. 查看晨午晚检页面顶部的调试信息面板
4. 确认 `角色` 字段是否为 `doctor`

#### 步骤2: 检查 Cookie
1. 打开浏览器开发者工具
2. 进入 Application/Storage 标签
3. 查看 Cookies
4. 确认 `session-id` cookie 是否存在

#### 步骤3: 检查后端日志
1. 查看服务器日志文件：
   ```bash
   tail -f /app/work/logs/bypass/app.log
   ```
2. 点击批量填充按钮
3. 查看日志中是否有 `[批量填充]` 开头的日志
4. 检查用户信息是否正确

#### 步骤4: 使用调试接口
1. 获取会话信息：
   ```bash
   curl http://localhost:5000/api/debug/session
   ```
2. 直接测试批量填充：
   ```bash
   curl -X POST http://localhost:5000/api/debug/bulk-fill-test \
     -H "Content-Type: application/json" \
     -d '{"date":"2026-03-06","checkType":"morning"}'
   ```

## 下一步建议

### 立即行动
1. 以校医身份登录系统
2. 查看晨午晚检页面的调试信息
3. 尝试点击批量填充按钮
4. 查看浏览器控制台和服务器日志

### 如果仍然无法使用
1. 检查数据库中用户角色的实际值：
   ```sql
   SELECT id, username, role FROM users WHERE username = 'your_username';
   ```
2. 确认角色字段是否为 `'doctor'`
3. 如果不是，更新角色：
   ```sql
   UPDATE users SET role = 'doctor' WHERE username = 'your_username';
   ```

### 如果调试接口也不工作
1. 检查 Session Cookie 是否正确设置
2. 使用浏览器开发者工具检查网络请求
3. 确认请求是否携带了 Cookie
4. 检查登录接口是否成功返回了 `user` 信息

## 预期结果

### 正常情况
- 校医登录后，能看到批量填充按钮
- 点击批量填充按钮，能正常填充数据
- 自动填充页面能正常访问
- 服务器日志中能看到详细的调试信息

### 异常情况
- 如果看不到批量填充按钮：
  - 检查调试信息中的 `角色` 字段
  - 如果不是 `doctor`，需要更新数据库
- 如果点击按钮无反应：
  - 检查浏览器控制台是否有错误
  - 检查网络请求是否成功
  - 查看服务器日志中的错误信息

## 总结

本次排查主要添加了以下功能：

1. **前端调试信息显示**：在晨午晚检页面顶部显示当前用户信息
2. **后端调试日志**：在批量填充和自动填充功能中添加详细日志
3. **调试接口**：创建 `/api/debug/session` 和 `/api/debug/bulk-fill-test` 用于排查问题
4. **持久化修复**：修复 Zustand store 的 localStorage 持久化配置

建议用户按照"使用指南"中的步骤进行排查，根据实际情况定位问题所在。
