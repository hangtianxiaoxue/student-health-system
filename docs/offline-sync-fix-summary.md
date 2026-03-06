# 同步设置开关修复说明

## 问题描述

在"离线同步"页面中，同步设置的开关总是显示为关闭状态，无法切换。

## 根本原因

在 `src/app/dashboard/offline/page.tsx` 文件中，Switch 组件没有添加状态管理：

**修改前的代码**：
```tsx
<Switch />
```

这个 Switch 组件缺少以下必需的属性：
- `checked` - 开关的当前状态
- `onCheckedChange` - 状态变化时的回调函数

导致：
- 开关始终显示为关闭状态
- 无法点击切换
- 输入框的值也无法修改

## 修复内容

### 1. 添加状态管理

```tsx
import { useState } from 'react';

// 添加状态
const [autoSync, setAutoSync] = useState(false);
const [syncInterval, setSyncInterval] = useState(5);
const [dataRetentionDays, setDataRetentionDays] = useState(365);
```

### 2. 绑定 Switch 组件

```tsx
<Switch
  checked={autoSync}
  onCheckedChange={setAutoSync}
/>
```

### 3. 绑定输入框

```tsx
<Input
  type="number"
  value={syncInterval}
  onChange={(e) => setSyncInterval(parseInt(e.target.value))}
  min="1"
  max="60"
  disabled={!autoSync}
/>
```

### 4. 显示当前状态

在页面底部显示当前设置的状态：

```tsx
<p className="text-xs text-muted-foreground">
  自动同步：{autoSync ? '已启用' : '已禁用'}，间隔：{syncInterval} 分钟
</p>
<p className="text-xs text-muted-foreground">
  数据保留天数：{dataRetentionDays} 天
</p>
```

## 功能说明

### 自动同步开关

- **关闭状态（默认）**：不自动同步数据
- **开启状态**：每隔指定时间自动同步数据

### 同步间隔

- **最小值**：1 分钟
- **最大值**：60 分钟
- **默认值**：5 分钟
- **禁用状态**：当自动同步关闭时，该输入框被禁用

### 数据保留设置

- **最小值**：1 天
- **默认值**：365 天
- **说明**：超过此时间的历史数据将被自动清理

## 使用方法

### 开启自动同步

1. 进入"离线同步"页面
2. 找到"同步设置"卡片
3. 点击"自动同步"开关，开启同步
4. 根据需要调整同步间隔（1-60 分钟）

### 设置数据保留时间

1. 找到"数据保留设置"卡片
2. 修改"数据保存时间"的值
3. 设置完成后会自动保存到页面状态

## 注意事项

1. **当前实现**：设置仅保存在页面状态中，刷新页面后会重置为默认值
2. **持久化**：如果需要持久化保存，需要将设置保存到数据库或 localStorage
3. **自动同步功能**：当前仅提供了 UI 界面，实际的自动同步逻辑需要额外实现

## 后续改进建议

### 1. 持久化设置

将设置保存到系统设置表中：

```typescript
// 保存设置到数据库
await systemSettingManager.upsertSetting('autoSyncEnabled', autoSync);
await systemSettingManager.upsertSetting('syncInterval', syncInterval);
await systemSettingManager.upsertSetting('dataRetentionDays', dataRetentionDays);
```

### 2. 实现自动同步逻辑

使用定时器或 setInterval 实现自动同步：

```typescript
useEffect(() => {
  let interval: NodeJS.Timeout;

  if (autoSync) {
    interval = setInterval(() => {
      syncData();
    }, syncInterval * 60 * 1000);
  }

  return () => {
    if (interval) {
      clearInterval(interval);
    }
  };
}, [autoSync, syncInterval]);
```

### 3. 实现数据清理逻辑

定期清理超过保留时间的历史数据：

```typescript
useEffect(() => {
  const cleanupOldData = async () => {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - dataRetentionDays);

    await healthRecordManager.deleteHealthRecords({
      filters: {
        date: {
          lt: cutoffDate,
        },
      },
    });
  };

  // 每天清理一次
  const interval = setInterval(cleanupOldData, 24 * 60 * 60 * 1000);

  return () => clearInterval(interval);
}, [dataRetentionDays]);
```

## 相关文件

- `src/app/dashboard/offline/page.tsx` - 离线同步页面
- `src/lib/scheduler.ts` - 定时任务调度器
- `src/storage/database/systemSettingManager.ts` - 系统设置管理器

## 修复日期

2026-03-06
