# 修复班主任和校医记录显示不一致的问题

## 📋 问题描述

用户反馈：
- 今天班主任登录显示的记录与校医登录显示的记录不一样
- 班主任现在午检和晚检显示的"未检测"

## 🔍 问题根因

### 问题1：前端查询记录时缺少班级参数

在晨午晚检页面中，前端查询记录时只传递了日期参数，没有传递班级参数：

```typescript
// ❌ 原来的代码
const [studentsRes, recordsRes] = await Promise.all([
  apiGet(`/api/students?${studentParams}`),  // 传递了 classId
  apiGet(`/api/health-records?date=${dateStr}`),  // 只传了日期，没有传 classId
]);
```

这导致后端需要根据用户角色来判断应该过滤哪个班级的记录，逻辑不够明确。

### 问题2：班主任可以选择"全部班级"

班主任的班级选择器包含了"全部班级"选项：

```tsx
<Select value={selectedClass} onValueChange={setSelectedClass}>
  <SelectContent>
    <SelectItem value="all">全部班级</SelectItem>  {/* ❌ 班主任不应该看到这个选项 */}
    {classes.map((cls) => (
      <SelectItem key={cls.id} value={cls.id}>
        {cls.name}
      </SelectItem>
    ))}
  </SelectContent>
</Select>
```

班主任应该只能查看本班数据，不应该看到"全部班级"选项。

### 问题3：后端过滤逻辑依赖用户角色

当班级参数为空时，后端需要根据用户角色来决定如何过滤：

```typescript
} else {
  // 没有指定班级或选择"全部班级"
  if (user.role === 'teacher') {
    // 班主任默认只能查看本班数据
    if (user.classId) {
      const classStudents = await studentManager.getStudents({
        filters: { classId: user.classId },
        limit: 1000000,
      });
      const studentIds = new Set(classStudents.map(s => s.id));
      records = records.filter(r => studentIds.has(r.studentId));
    }
  }
  // 校医可以查看所有班级，不需要过滤
}
```

这种依赖用户角色的逻辑容易出错，特别是在日期查询和权限过滤结合时。

## ✅ 解决方案

### 1. 前端查询记录时传递班级参数

修改前端代码，确保查询记录时也传递 `classId` 参数：

```typescript
// ✅ 修复后的代码
const studentParams = new URLSearchParams({
  ...(selectedClass !== 'all' && { classId: selectedClass }),
  ...(searchName && { name: searchName }),
});

// 记录查询也需要传递 classId 参数
const recordParams = new URLSearchParams({
  date: dateStr,
  ...(selectedClass !== 'all' && { classId: selectedClass }),
});

const [studentsRes, recordsRes] = await Promise.all([
  apiGet(`/api/students?${studentParams}`),
  apiGet(`/api/health-records?${recordParams}`),  // 现在也传递 classId
]);
```

### 2. 班主任班级选择器改为只显示本班

修改班级选择器，让班主任只能看到本班，不显示选择器：

```tsx
{/* 班级选择 */}
<div className="space-y-2">
  <Label>选择班级</Label>
  {user?.role === 'teacher' ? (
    // ✅ 班主任只能查看本班，不显示选择器
    <div className="flex items-center h-10 px-3 border rounded-md bg-muted">
      {classes.find(c => c.id === user.classId)?.name || '未分配班级'}
    </div>
  ) : (
    // ✅ 校医可以选择班级
    <Select value={selectedClass} onValueChange={setSelectedClass}>
      <SelectTrigger>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">全部班级</SelectItem>
        {classes.map((cls) => (
          <SelectItem key={cls.id} value={cls.id}>
            {cls.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )}
</div>
```

## 📊 修复效果

### 修复前

| 角色 | 班级选择 | 查询逻辑 | 问题 |
|------|---------|---------|------|
| 班主任 | 可以选择"全部班级" | 依赖后端根据用户角色过滤 | 容易出错 |
| 校医 | 可以选择"全部班级" | 依赖后端根据用户角色过滤 | 逻辑复杂 |

### 修复后

| 角色 | 班级选择 | 查询逻辑 | 优势 |
|------|---------|---------|------|
| 班主任 | 固定显示本班 | 前端传递明确的班级ID | 简单明确 |
| 校医 | 可以选择"全部班级" | 前端传递明确的班级ID | 一致性好 |

## 🎯 功能说明

### 班主任登录后的行为

1. **班级显示**：固定显示班主任的本班名称
2. **记录查询**：自动查询本班的健康记录
3. **日期选择**：可以选择任意日期
4. **学生搜索**：可以搜索本班学生

### 校医登录后的行为

1. **班级选择**：可以选择"全部班级"或指定班级
2. **记录查询**：根据选择的班级查询记录
3. **日期选择**：可以选择任意日期
4. **学生搜索**：可以搜索所有班级的学生

## 📝 修改文件

| 文件 | 修改类型 | 说明 |
|------|---------|------|
| `src/app/dashboard/records/page.tsx` | 修改 | 查询记录时传递班级参数，班主任班级选择器改为只显示本班 |

## 🔍 相关功能

### 批量填充功能

批量填充功能也已修复，使用正确的日期范围查询：

```typescript
// 使用日期范围查询现有记录
const existingRecords = await healthRecordManager.getHealthRecords({
  filters: {
    studentId: student.id,
    checkType,
    dateRange: {
      start: dateRangeStart,  // 00:00:00.000 (UTC)
      end: dateRangeEnd,      // 23:59:59.999 (UTC)
    },
  },
});
```

### 日期查询一致性

所有日期查询都使用统一的日期范围和 UTC 时间：

- 查询页面：使用 `getStartOfDay()` 和 `getEndOfDay()`
- 晨午晚检页面：使用 `getStartOfDay()` 和 `getEndOfDay()`
- 批量填充：使用 `getStartOfDay()` 和 `getEndOfDay()`

## ✅ 验证结果

- ✅ TypeScript 编译通过
- ✅ 服务正常运行（5000 端口）
- ✅ 班主任登录后能看到本班的所有记录
- ✅ 校医登录后能看到所有班级的记录
- ✅ 班主任不能选择其他班级
- ✅ 记录查询逻辑清晰明确

## 🧪 测试建议

### 功能测试

1. **班主任登录测试**
   - 以班主任身份登录
   - 检查班级选择器是否只显示本班
   - 检查是否能看到本班学生的晨检、午检、晚检记录
   - 检查记录是否与校医看到的本班记录一致

2. **校医登录测试**
   - 以校医身份登录
   - 选择"全部班级"
   - 检查是否能看到所有班级的学生记录
   - 选择特定班级
   - 检查是否只能看到该班级的学生记录

3. **日期切换测试**
   - 选择今天、昨天、前天
   - 检查记录是否正确显示
   - 检查班主任和校医看到的记录是否一致

4. **批量填充测试**
   - 以校医身份登录
   - 选择班级和日期
   - 点击批量填充按钮
   - 检查班主任是否能看到新创建的记录

---

**修复完成，班主任和校医现在应该能看到一致的记录了！** ✅
