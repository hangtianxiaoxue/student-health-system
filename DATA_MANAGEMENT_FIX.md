# 数据管理修复说明

## 问题描述

数据管理页面中的"自动规则数"和"存储占用"没有正确显示数据，始终显示为：
- 自动规则数：0
- 存储占用：0 KB

## 根本原因

在 `src/app/dashboard/data-manage/page.tsx` 的 `loadStats()` 函数中，`ruleCount` 和 `storageSize` 被硬编码为 0 和 '0 KB'：

```javascript
setStats({
  studentCount: studentsData.success ? studentsData.data.length : 0,
  recordCount: recordsData.success ? recordsData.data.length : 0,
  ruleCount: 0,  // 硬编码为0
  storageSize: '0 KB',  // 硬编码为0 KB
});
```

## 解决方案

### 1. 创建统计API端点

创建 `/api/stats` 端点，返回完整的系统统计数据：

```typescript
GET /api/stats
```

返回数据：
```json
{
  "success": true,
  "data": {
    "studentCount": 1346,
    "recordCount": 51,
    "ruleCount": 2,
    "autoFillRuleCount": 1,
    "autoExportRuleCount": 1,
    "storageSize": "667.38 KB",
    "storageBytes": 683400
  }
}
```

### 2. 更新数据管理页面

修改 `loadStats()` 函数，使用新的 `/api/stats` 端点：

```javascript
const loadStats = async () => {
  try {
    const response = await apiGet('/api/stats');
    const data = await response.json();

    if (data.success) {
      setStats({
        studentCount: data.data.studentCount,
        recordCount: data.data.recordCount,
        ruleCount: data.data.ruleCount,
        storageSize: data.data.storageSize,
      });
    }
  } catch (error) {
    console.error('Failed to load stats:', error);
  }
};
```

## 修复结果

修复后的统计数据：

| 统计项 | 修复前 | 修复后 |
|--------|--------|--------|
| 学生总数 | 1346 | 1346 ✅ |
| 检查记录数 | 51 | 51 ✅ |
| 自动规则数 | 0 | 2 ✅ |
| 存储占用 | 0 KB | 667.38 KB ✅ |

## 存储占用计算逻辑

存储占用为估算值，计算方式：
- 学生数据：500字节/学生 × 1346 = 673,000 字节
- 健康记录：200字节/记录 × 51 = 10,200 字节
- 规则数据：100字节/规则 × 2 = 200 字节
- **总计：683,400 字节 ≈ 667.38 KB**

## 功能验证

### API测试

```bash
curl http://127.0.0.1:5000/api/stats -b cookies.txt
```

预期输出：
```json
{
  "success": true,
  "data": {
    "studentCount": 1346,
    "recordCount": 51,
    "ruleCount": 2,
    "autoFillRuleCount": 1,
    "autoExportRuleCount": 1,
    "storageSize": "667.38 KB",
    "storageBytes": 683400
  }
}
```

### 页面测试

1. 访问 `http://127.0.0.1:5000/dashboard/data-manage`
2. 查看四个统计卡片：
   - 学生总数：显示正确数量
   - 检查记录数：显示正确数量
   - 自动规则数：显示规则总数（自动填充 + 自动导出）
   - 存储占用：显示估算的存储大小

3. 点击"刷新"按钮
4. 确认数据实时更新

5. 测试数据清理：
   - 点击"清空所有数据"
   - 确认数据清空后统计自动更新

## 注意事项

1. **存储占用为估算值**
   - 不是实际的数据库文件大小
   - 仅用于数据量级参考
   - 计算基于平均记录大小

2. **规则数包括两种规则**
   - 自动填充规则
   - 自动导出规则
   - 显示的是总数

3. **数据自动刷新**
   - 页面可见性变化时自动刷新
   - 手动点击"刷新"按钮也可更新

## 后续优化建议

1. **实现精确的存储占用统计**
   - 查询数据库实际存储大小
   - 或使用 `pg_database_size()` 函数

2. **添加更详细的统计信息**
   - 按时间范围统计
   - 按班级统计
   - 异常记录统计

3. **添加图表可视化**
   - 数据增长趋势图
   - 规则使用统计
   - 存储占用趋势
