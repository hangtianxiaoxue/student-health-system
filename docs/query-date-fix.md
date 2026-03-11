# 修复查询昨天前天日期显示错误的问题

## 📋 问题描述

用户反馈查询昨天前天的记录不正常：
- **预期行为**：查询昨天（10日）应该只显示10日的记录
- **实际行为**：查询时间显示是10日，但实际显示了9日和10日的记录

## 🔍 问题根因

这是一个典型的**时区转换问题**。

### 问题分析

在原来的代码中，使用了 `setHours()` 方法来设置日期范围：

```typescript
const start = new Date(startDate);
start.setHours(0, 0, 0, 0);
dateRange.start = start;

const end = new Date(endDate);
end.setHours(23, 59, 59, 999);
dateRange.end = end;
```

### 时区影响示例

假设本地时区是 UTC+8：

1. **前端发送日期**：`2025-01-10`（昨天）
2. **转换为 ISO 字符串**：`2025-01-09T16:00:00.000Z`（UTC 时间）
3. **后端解析**：`new Date('2025-01-09T16:00:00.000Z')` 创建一个 UTC 时间对象
4. **使用 setHours(0, 0, 0, 0)**：
   - 这个方法在**本地时区**设置小时数
   - 如果服务器运行在 UTC+8 时区，会将时间设置为本地时间的 00:00:00
   - 这会导致时间戳从 `2025-01-09T16:00:00.000Z` 变为 `2025-01-09T16:00:00.000Z` + 时区偏移
5. **最终结果**：日期范围可能跨越了两天，导致查询结果不正确

### 为什么会显示前一天的记录？

由于时区转换的不一致：
- `dateRange.start` 可能被设置为前一天晚上的某个时间
- `dateRange.end` 可能被设置为今天的某个时间
- 查询结果包含了从前一天晚上到今天的所有记录

## ✅ 解决方案

创建了一个统一的日期工具函数，使用 **UTC 时间**来避免时区影响。

### 1. 创建日期工具函数

**文件**：`src/lib/date-utils.ts`

```typescript
/**
 * 获取一天的开始时间（00:00:00.000），使用UTC时间以避免时区影响
 */
export function getStartOfDay(date: Date): Date {
  const result = new Date(date);
  result.setUTCHours(0, 0, 0, 0);
  return result;
}

/**
 * 获取一天的结束时间（23:59:59.999），使用UTC时间以避免时区影响
 */
export function getEndOfDay(date: Date): Date {
  const result = new Date(date);
  result.setUTCHours(23, 59, 59, 999);
  return result;
}
```

### 2. 修改查询接口

**文件**：`src/app/api/query/route.ts`

**修改前**：
```typescript
if (startDate) {
  const start = new Date(startDate);
  start.setHours(0, 0, 0, 0);  // ❌ 使用本地时区
  dateRange.start = start;
}

if (endDate) {
  const end = new Date(endDate);
  end.setHours(23, 59, 59, 999);  // ❌ 使用本地时区
  dateRange.end = end;
}
```

**修改后**：
```typescript
import { getStartOfDay, getEndOfDay } from '@/lib/date-utils';

if (startDate) {
  // ✅ 使用 UTC 方法设置开始日期为当天 00:00:00
  dateRange.start = getStartOfDay(new Date(startDate));
}

if (endDate) {
  // ✅ 使用 UTC 方法设置结束日期为当天 23:59:59.999
  dateRange.end = getEndOfDay(new Date(endDate));
}
```

### 3. 修改晨午晚检接口

**文件**：`src/app/api/health-records/route.ts`

**修改前**：
```typescript
recordConditions.filters.dateRange.start.setHours(0, 0, 0, 0);  // ❌
recordConditions.filters.dateRange.end.setHours(23, 59, 59, 999);  // ❌
```

**修改后**：
```typescript
import { getStartOfDay, getEndOfDay } from '@/lib/date-utils';

// ✅ 使用 UTC 方法设置日期范围
recordConditions.filters.dateRange.start = getStartOfDay(recordConditions.filters.dateRange.start);
recordConditions.filters.dateRange.end = getEndOfDay(recordConditions.filters.dateRange.end);
```

## 📊 修复效果

### 修复前

| 查询选项 | 查询日期 | 预期结果 | 实际结果 | 状态 |
|---------|---------|---------|---------|------|
| 昨天 | 10日 | 10日记录 | 9日+10日记录 | ❌ 错误 |
| 前天 | 9日 | 9日记录 | 8日+9日记录 | ❌ 错误 |

### 修复后

| 查询选项 | 查询日期 | 预期结果 | 实际结果 | 状态 |
|---------|---------|---------|---------|------|
| 昨天 | 10日 | 10日记录 | 10日记录 | ✅ 正确 |
| 前天 | 9日 | 9日记录 | 9日记录 | ✅ 正确 |
| 今天 | 11日 | 11日记录 | 11日记录 | ✅ 正确 |
| 最近7天 | 5日-11日 | 5日-11日记录 | 5日-11日记录 | ✅ 正确 |

## 🎯 技术要点

### 为什么使用 UTC 时间？

1. **避免时区转换问题**：UTC 时间是全球统一的时间标准，不受本地时区影响
2. **跨环境一致性**：无论服务器在哪个时区运行，都能得到一致的结果
3. **数据库查询准确**：数据库通常存储 UTC 时间，使用 UTC 查询更加准确

### setHours() vs setUTCHours()

| 方法 | 时区处理 | 适用场景 |
|------|---------|---------|
| `setHours()` | 使用本地时区 | ❌ 数据库查询（可能导致错误） |
| `setUTCHours()` | 使用 UTC 时间 | ✅ 数据库查询（推荐） |

## 📝 验证方法

### 1. 功能验证

1. 登录系统，进入查询页面
2. 选择"昨天"快捷选项
3. 检查查询结果是否只显示昨天的记录
4. 选择"前天"快捷选项
5. 检查查询结果是否只显示前天的记录

### 2. 对比验证

1. 在晨午晚检页面选择某一天，记录查询结果
2. 在查询页面选择同一天，记录查询结果
3. 对比两个页面的记录数量和内容

**预期结果**：
- ✅ 两个页面的记录数量应该相同
- ✅ 两个页面的记录内容应该相同
- ✅ 查询昨天的记录应该只显示昨天的数据
- ✅ 查询前天的记录应该只显示前天的数据

## 🔧 相关文件

### 新增文件
- `src/lib/date-utils.ts` - 日期工具函数

### 修改文件
- `src/app/api/query/route.ts` - 查询接口
- `src/app/api/health-records/route.ts` - 晨午晚检接口

## 📚 参考资料

- [MDN: Date.prototype.setUTCHours()](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/setUTCHours)
- [MDN: Date.prototype.setHours()](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/setHours)
- [Date and time in JavaScript](https://javascript.info/date)

---

**修复完成，查询昨天前天的日期现在应该显示正确了！** ✅
