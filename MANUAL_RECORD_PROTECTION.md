# 班主任手动记录保护机制说明

## 功能概述

系统支持校医端关机时班主任正常工作，校医端开机后自动填充过时记录，但不覆盖班主任已修改的记录。

## 核心机制

### 1. isAutoFill 标志位

| 值 | 含义 | 可否被自动填充覆盖 |
|----|------|---------------------|
| `true` | 自动填充的记录 | ✅ 可以覆盖 |
| `false` | 手动修改的记录 | ❌ 不可覆盖 |

### 2. 记录来源标识

| 来源 | isAutoFill | checkedBy |
|------|-----------|-----------|
| 自动填充 | `true` | 校医ID |
| 班主任创建 | `false` | 班主任ID |
| 班主任修改 | `false` | 班主任ID |
| 校医手动创建 | `false` | 校医ID |

## 工作流程

### 场景1：校医端关机，班主任独立工作

```
1. 班主任登录（Session有效期30天）
   ↓
2. 班主任为学生A创建晨检记录
   → 记录标记：isAutoFill: false
   → 记录标记：checkedBy: 班主任ID
   ↓
3. 班主任为学生B修改午检记录
   → 记录标记：isAutoFill: false
   → 记录标记：checkedBy: 班主任ID
```

**特点**：
- ✅ 不依赖校医端状态
- ✅ 可以正常登录、创建、修改记录
- ✅ 所有操作都标记为手动修改

### 场景2：校医端开机，自动填充启动

```
1. 校医端开机，登录
   ↓
2. 定时任务启动（每分钟检查）
   ↓
3. 补执行任务启动（每小时检查过去7天）
   ↓
4. 检查每条记录：
   - 如果记录不存在 → 创建新记录（isAutoFill: true）
   - 如果记录存在且 isAutoFill: true → 更新记录（isAutoFill: true）
   - 如果记录存在且 isAutoFill: false → 跳过，不覆盖 ✅
```

**特点**：
- ✅ 自动补执行过去7天的遗漏记录
- ✅ 严格遵守不覆盖手动修改记录的规则
- ✅ 记录详细的日志

## 代码实现

### 1. 班主任创建/更新记录

```typescript
// /api/health-records/route.ts - POST
await healthRecordManager.createHealthRecord({
  studentId,
  date,
  checkType,
  healthStatus,
  symptoms,
  disposition,
  checkedBy: user.id,
  isAutoFill: false,  // ✅ 标记为手动修改
});

// /api/health-records/route.ts - PUT
const updatedData = {
  ...updateData,
  isAutoFill: false,  // ✅ 标记为手动修改
};
```

### 2. 自动填充逻辑

```typescript
// /lib/scheduler.ts - executeAutoFillForDate
if (existingRecord) {
  if (existingRecord.isAutoFill) {
    // ✅ 覆盖：这是自动填充的记录
    await healthRecordManager.updateHealthRecord(...);
    ruleUpdated++;
  } else {
    // ✅ 跳过：这是手动修改的记录
    ruleSkipped++;
    console.log('跳过手动填写的记录');
  }
}
```

### 3. 补执行逻辑

```typescript
// /lib/scheduler.ts - catchUpMissedAutoFill
// 使用相同的 executeAutoFillForDate 函数
// 遵循相同的保护规则
const result = await executeAutoFillForDate(
  checkType,
  targetDate,
  rule,
  doctorUser,
  classIds
);
```

## 测试方法

### 方法1：使用测试API

```bash
curl -X POST http://localhost:5000/api/debug/test-manual-record-protection \
  -H "Content-Type: application/json" \
  -H "Cookie: session=<your-session>" \
  -d '{"testDate": "2026-03-09"}'
```

### 方法2：手动测试

```
1. 登录班主任账号
2. 为某个学生创建晨检记录（设置为"异常"）
3. 退出登录
4. 登录校医账号
5. 创建自动填充规则（包含该班级）
6. 等待自动填充执行或手动触发
7. 检查该学生的晨检记录是否仍然是"异常"
   → 应该保持不变（未被覆盖）✅
```

## 日志示例

### 成功保护（跳过手动记录）

```
[2026-03-09 08:05:00] 规则 "2026年3月自动填充" 匹配成功，开始执行...
[2026-03-09 08:05:01] 规则 "2026年3月自动填充" 找到 1346 个学生，开始填充...
[2026-03-09 08:05:02] 跳过手动填写的记录: 学生ID xxx, 日期 2026-03-09, 类型 morning
[2026-03-09 08:05:03] 跳过手动填写的记录: 学生ID yyy, 日期 2026-03-09, 类型 noon
[2026-03-09 08:05:10] 规则 "2026年3月自动填充" 执行成功: 成功 1000 条, 更新 50 条, 跳过 296 条
```

### 补执行场景

```
[2026-03-09 09:00:00] 开始检查并补执行历史未执行的自动填充任务...
[2026-03-09 09:00:01] 检查日期: 2026-03-08
[2026-03-09 09:00:02] 补执行成功: 规则="2026年3月自动填充", 日期=2026-03-08, morning, 成功=500, 更新=100
[2026-03-09 09:00:03] 跳过手动记录: 学生ID zzz, 日期 2026-03-08, noon (班主任已修改)
[2026-03-09 09:00:10] 补执行检查完成
```

## 注意事项

### 1. Session管理
- 班主任Session有效期：30天
- 建议：定期检查Session是否过期，及时重新登录

### 2. 权限控制
- 班主任只能查看和修改本班学生的记录
- 校医可以查看和修改所有学生的记录

### 3. 数据一致性
- 自动填充和手动修改使用相同的数据库
- 通过 `isAutoFill` 标志位区分记录来源

### 4. 补执行范围
- 补执行任务检查过去7天的数据
- 如果超过7天，需要手动创建记录或调整规则

## 故障排查

### 问题1：班主任记录被覆盖

**检查步骤**：
1. 查看记录的 `isAutoFill` 字段
2. 查看服务器日志中的"跳过手动填写的记录"日志
3. 检查是否误用了自动填充API

### 问题2：自动填充没有执行

**检查步骤**：
1. 检查自动填充规则是否启用（status: 'active'）
2. 检查日期是否在规则范围内
3. 检查定时任务是否启动
4. 查看服务器日志

### 问题3：补执行没有补全记录

**检查步骤**：
1. 检查自动填充历史记录
2. 检查记录是否已标记为手动修改
3. 手动触发补执行API

## 总结

✅ **系统完全满足需求**：
1. 校医端关机时，班主任可以正常登录、修改记录
2. 校医端开机后，自动填充过时记录
3. 自动填充不会覆盖班主任手动修改的记录
4. 补执行机制也遵循相同的保护规则

✅ **核心机制**：
- `isAutoFill` 标志位区分记录来源
- 自动填充只覆盖 `isAutoFill: true` 的记录
- 跳过 `isAutoFill: false` 的记录（班主任手动修改）

✅ **数据完整性**：
- 记录修改人信息（checkedBy）
- 详细的日志记录
- 执行历史追踪
