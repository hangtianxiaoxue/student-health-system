# 天河街道航天小学学生疾病追踪系统

## 系统概述

本系统是为天河街道航天小学设计的学生健康管理系统，用于记录和追踪学生的晨午晚检健康状况。系统支持校医和班主任两种角色登录，实现学生健康数据的录入、查询、统计和导出功能。

## 技术栈

- **框架**: Next.js 16 (App Router)
- **语言**: TypeScript 5
- **UI 组件**: shadcn/ui
- **样式**: Tailwind CSS 4
- **数据库**: PostgreSQL (使用 Drizzle ORM)
- **状态管理**: Zustand
- **表单验证**: Zod
- **数据处理**: xlsx (Excel导入导出)
- **日期处理**: date-fns

## 默认账号

### 校医账号
- 用户名: `admin`
- 密码: `admin123`
- 权限: 拥有系统全部权限

### 班主任测试账号
- 张老师
  - 用户名: `zhanglaoshi`
  - 密码: `123456`
  - 班级: 一年级1班

- 李老师
  - 用户名: `lilaoshi`
  - 密码: `123456`
  - 班级: 一年级2班

## 功能模块

### 1. 系统概览
- 显示学生总数、今日异常数、检查完成率、班级总数等统计信息
- 班主任信息卡片（姓名、班级、电话、学生人数、今日异常数、完成率）
- 今日检查情况表格
- 系统提醒（异常记录等）

### 2. 晨午晚检记录
- 按日期、班级、学生姓名查询检查记录
- 健康状况选项：正常（绿色）、异常（红色）、事假（黄色）
- 异常时需填写症状和处置
- 支持手动修改和导出

### 3. 数据查询
- 按日期范围、班级、健康状况查询检查记录
- 支持导出查询结果

### 4. 数据导入
- 支持 Excel 格式（.xlsx 或 .xls）批量导入学生信息
- 提供导入模板下载

### 5. 自动填充设置
- 创建自动填充规则（规则名称、年份、班级、时段、日期）
- 启用/停用/删除规则
- 查看填充历史记录

### 6. 自动导出设置
- 创建自动导出规则（导出内容、格式、频率、时间）
- 启用/停用/删除规则
- 查看导出历史记录

### 7. 数据管理
- 数据备份（导出所有数据到 JSON）
- 数据恢复
- 数据清理（清空所有数据、清理历史记录）
- 导出统计报表

### 8. 离线设置
- 自动同步间隔设置
- 数据保存时间设置
- 离线状态显示（网络状态、IndexedDB、Service Worker、存储使用等）

## 权限说明

### 校医权限
- 所有功能模块的完整权限
- 可以管理所有班级和学生的数据

### 班主任权限
- 仅可查看和管理本班级学生的数据
- 可访问：系统概览、晨午晚检记录、数据查询

## 初始化系统

首次使用前，需要初始化默认用户账号：

```bash
curl -X POST http://localhost:5000/api/init -H "Content-Type: application/json"
```

## 项目结构

```
src/
├── app/
│   ├── api/                    # API 路由
│   │   ├── auth/             # 认证相关 API
│   │   └── init/            # 初始化 API
│   ├── dashboard/            # 仪表盘页面
│   │   ├── overview/         # 系统概览
│   │   ├── records/          # 晨午晚检记录
│   │   ├── query/            # 数据查询
│   │   ├── import/           # 数据导入
│   │   ├── auto-fill/        # 自动填充设置
│   │   ├── auto-export/      # 自动导出设置
│   │   ├── data-manage/      # 数据管理
│   │   └── offline/          # 离线设置
│   ├── login/                # 登录页面
│   └── page.tsx             # 首页（重定向到登录）
├── components/
│   ├── ui/                  # shadcn/ui 组件
│   └── dashboard-layout.tsx  # 主仪表盘布局
├── lib/
│   ├── auth.ts              # 认证工具（密码加密）
│   ├── session.ts           # 会话管理
│   └── utils.ts            # 工具函数
├── storage/
│   └── database/
│       ├── shared/
│       │   └── schema.ts    # 数据库 schema
│       ├── userManager.ts   # 用户管理
│       ├── classManager.ts  # 班级管理
│       ├── studentManager.ts # 学生管理
│       ├── healthRecordManager.ts # 健康记录管理
│       ├── autoFillRuleManager.ts # 自动填充规则管理
│       ├── autoExportRuleManager.ts # 自动导出规则管理
│       ├── notificationManager.ts # 通知管理
│       ├── systemSettingManager.ts # 系统设置管理
│       └── index.ts        # 统一导出
└── store/
    └── app.ts             # 全局状态管理
```

## 开发命令

```bash
# 安装依赖
pnpm install

# 启动开发服务器
pnpm dev

# 构建生产版本
pnpm build

# 启动生产服务器
pnpm start

# 类型检查
pnpm ts-check
```

## 注意事项

1. **密码安全**: 所有密码使用 bcrypt 加密存储
2. **权限控制**: 基于角色的访问控制（RBAC）
3. **数据验证**: 使用 Zod 进行数据验证
4. **类型安全**: 全面使用 TypeScript
5. **响应式设计**: 支持桌面端和移动端

## 后续优化建议

1. 实现自动填充和自动导出的实际功能
2. 添加数据导入的实际 API 实现
3. 完善离线支持（Service Worker 和 IndexedDB）
4. 添加数据导出的实际 API 实现
5. 实现通知中心的实时推送功能
6. 添加更多的数据统计和可视化图表
7. 实现批量操作功能
8. 添加操作日志记录
