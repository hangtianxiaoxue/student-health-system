import { sql } from "drizzle-orm";
import {
  pgTable,
  text,
  varchar,
  timestamp,
  boolean,
  integer,
  jsonb,
  index,
} from "drizzle-orm/pg-core";
import { createSchemaFactory } from "drizzle-zod";
import { z } from "zod";

// 用户表（校医和班主任）
export const users = pgTable(
  "users",
  {
    id: varchar("id", { length: 36 })
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    username: varchar("username", { length: 255 }).notNull().unique(),
    password: text("password").notNull(),
    role: varchar("role", { length: 20 }).notNull(), // 'doctor' 或 'teacher'
    name: varchar("name", { length: 128 }).notNull(),
    phone: varchar("phone", { length: 20 }),
    classId: varchar("class_id", { length: 50 }), // 班主任关联的班级ID
    isActive: boolean("is_active").default(true).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }),
  },
  (table) => ({
    usernameIdx: index("users_username_idx").on(table.username),
  })
);

// 班级表
export const classes = pgTable(
  "classes",
  {
    id: varchar("id", { length: 50 }).primaryKey(),
    name: varchar("name", { length: 128 }).notNull(),
    grade: varchar("grade", { length: 50 }), // 年级（可选）
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => ({
    nameIdx: index("classes_name_idx").on(table.name),
  })
);

// 学生表
export const students = pgTable(
  "students",
  {
    id: varchar("id", { length: 36 })
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    name: varchar("name", { length: 128 }).notNull(),
    gender: varchar("gender", { length: 10 }).notNull(), // 男/女
    guardianName: varchar("guardian_name", { length: 128 }).notNull(),
    guardianPhone1: varchar("guardian_phone1", { length: 20 }).notNull(),
    guardianPhone2: varchar("guardian_phone2", { length: 20 }), // 第二个监护人电话（可选）
    address: text("address").notNull(),
    classId: varchar("class_id", { length: 50 }).notNull(), // 关联班级
    headTeacherName: varchar("head_teacher_name", { length: 128 }).notNull(),
    headTeacherPhone: varchar("head_teacher_phone", { length: 20 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }),
  },
  (table) => ({
    classIdIdx: index("students_class_id_idx").on(table.classId),
    nameIdx: index("students_name_idx").on(table.name),
  })
);

// 健康检查记录表
export const healthRecords = pgTable(
  "health_records",
  {
    id: varchar("id", { length: 36 })
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    studentId: varchar("student_id", { length: 36 }).notNull(),
    date: timestamp("date", { withTimezone: true }).notNull(),
    checkType: varchar("check_type", { length: 20 }).notNull(), // 'morning' | 'noon' | 'evening'
    healthStatus: varchar("health_status", { length: 20 }).notNull(), // 'normal' | 'abnormal' | 'leave'
    symptoms: text("symptoms"), // 异常时必填
    disposition: text("disposition"), // 异常时必填
    isChecked: boolean("is_checked").default(true).notNull(), // 是否已检查
    isAutoFill: boolean("is_auto_fill").default(false).notNull(), // 是否自动填充
    checkedBy: varchar("checked_by", { length: 36 }), // 检查人ID（用户ID）
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }),
  },
  (table) => ({
    studentIdIdx: index("health_records_student_id_idx").on(table.studentId),
    dateIdx: index("health_records_date_idx").on(table.date),
    checkTypeIdx: index("health_records_check_type_idx").on(table.checkType),
    uniqueDateStudentType: index(
      "health_records_unique_date_student_type_idx"
    ).on(table.date, table.studentId, table.checkType),
  })
);

// 自动填充规则表
export const autoFillRules = pgTable(
  "auto_fill_rules",
  {
    id: varchar("id", { length: 36 })
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    name: varchar("name", { length: 255 }).notNull(),
    year: integer("year").notNull(),
    classIds: jsonb("class_ids").notNull(), // 班级ID数组 ['class1', 'class2']
    morningTime: varchar("morning_time", { length: 10 }).default("08:00").notNull(),
    noonTime: varchar("noon_time", { length: 10 }).default("12:00").notNull(),
    eveningTime: varchar("evening_time", { length: 10 }).default("16:30").notNull(),
    dates: jsonb("dates").notNull(), // 日期数组 ['2024-01-01', '2024-01-02']
    status: varchar("status", { length: 20 }).notNull().default("active"), // 'active' | 'inactive'
    createdBy: varchar("created_by", { length: 36 }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }),
  },
  (table) => ({
    statusIdx: index("auto_fill_rules_status_idx").on(table.status),
  })
);

// 自动填充历史表
export const autoFillHistory = pgTable(
  "auto_fill_history",
  {
    id: varchar("id", { length: 36 })
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    ruleId: varchar("rule_id", { length: 36 }).notNull(),
    filledDate: timestamp("filled_date", { withTimezone: true }).notNull(),
    affectedCount: integer("affected_count").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => ({
    ruleIdIdx: index("auto_fill_history_rule_id_idx").on(table.ruleId),
    filledDateIdx: index("auto_fill_history_filled_date_idx").on(table.filledDate),
  })
);

// 自动导出规则表
export const autoExportRules = pgTable(
  "auto_export_rules",
  {
    id: varchar("id", { length: 36 })
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    name: varchar("name", { length: 255 }).notNull(),
    exportType: varchar("export_type", { length: 50 }).notNull(), // 'all' | 'students' | 'health_records'
    format: varchar("format", { length: 20 }).notNull(), // 'excel' | 'json'
    frequency: varchar("frequency", { length: 20 }).notNull(), // 'daily' | 'weekly' | 'monthly' | 'custom'
    exportTime: varchar("export_time", { length: 10 }), // HH:mm (可选)
    dateRange: jsonb("date_range"), // 自定义频率时的日期范围
    year: integer("year").notNull(), // 导出年份
    classIds: jsonb("class_ids").notNull().default("[]"), // 班级ID数组
    exportFormat: varchar("export_format", { length: 20 }), // 导出格式 (xlsx/pdf)
    status: varchar("status", { length: 20 }).notNull().default("active"), // 'active' | 'inactive'
    createdBy: varchar("created_by", { length: 36 }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }),
  },
  (table) => ({
    statusIdx: index("auto_export_rules_status_idx").on(table.status),
  })
);

// 自动导出历史表
export const autoExportHistory = pgTable(
  "auto_export_history",
  {
    id: varchar("id", { length: 36 })
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    ruleId: varchar("rule_id", { length: 36 }).notNull(),
    exportedDate: timestamp("exported_date", { withTimezone: true }).notNull(),
    filePath: text("file_path").notNull(), // 导出文件路径（对象存储或本地）
    recordCount: integer("record_count").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => ({
    ruleIdIdx: index("auto_export_history_rule_id_idx").on(table.ruleId),
    exportedDateIdx: index("auto_export_history_exported_date_idx").on(table.exportedDate),
  })
);

// 通知消息表
export const notifications = pgTable(
  "notifications",
  {
    id: varchar("id", { length: 36 })
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    type: varchar("type", { length: 20 }).notNull(), // 'success' | 'warning' | 'danger' | 'info'
    message: text("message").notNull(),
    createdBy: varchar("created_by", { length: 36 }),
    isRead: jsonb("is_read").notNull().default("{}"), // 已读用户ID集合 {"userId1": true}
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }), // 3秒后过期
  },
  (table) => ({
    createdAtIdx: index("notifications_created_at_idx").on(table.createdAt),
  })
);

// 系统设置表
export const systemSettings = pgTable(
  "system_settings",
  {
    id: varchar("id", { length: 36 })
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    key: varchar("key", { length: 255 }).notNull().unique(),
    value: jsonb("value").notNull(),
    description: text("description"),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => ({
    keyIdx: index("system_settings_key_idx").on(table.key),
  })
);

// 使用 createSchemaFactory 配置 date coercion（处理前端 string → Date 转换）
const { createInsertSchema: createCoercedInsertSchema } =
  createSchemaFactory({
    coerce: { date: true },
  });

// === User Schemas ===
export const insertUserSchema = createCoercedInsertSchema(users).pick({
  username: true,
  password: true,
  role: true,
  name: true,
  phone: true,
  classId: true,
  isActive: true,
});

export const updateUserSchema = createCoercedInsertSchema(users)
  .pick({
    password: true,
    name: true,
    phone: true,
    classId: true,
    isActive: true,
  })
  .partial();

// === Class Schemas ===
export const insertClassSchema = createCoercedInsertSchema(classes).pick({
  id: true,
  name: true,
  grade: true,
});

export const updateClassSchema = createCoercedInsertSchema(classes)
  .pick({
    name: true,
    grade: true,
  })
  .partial();

// === Student Schemas ===
export const insertStudentSchema = createCoercedInsertSchema(students).pick({
  name: true,
  gender: true,
  guardianName: true,
  guardianPhone1: true,
  guardianPhone2: true,
  address: true,
  classId: true,
  headTeacherName: true,
  headTeacherPhone: true,
});

export const updateStudentSchema = createCoercedInsertSchema(students)
  .pick({
    name: true,
    gender: true,
    guardianName: true,
    guardianPhone1: true,
    guardianPhone2: true,
    address: true,
    classId: true,
    headTeacherName: true,
    headTeacherPhone: true,
  })
  .partial();

// === Health Record Schemas ===
export const insertHealthRecordSchema = createCoercedInsertSchema(healthRecords).pick({
  studentId: true,
  date: true,
  checkType: true,
  healthStatus: true,
  symptoms: true,
  disposition: true,
  isChecked: true,
  isAutoFill: true,
  checkedBy: true,
});

export const updateHealthRecordSchema = createCoercedInsertSchema(healthRecords)
  .pick({
    healthStatus: true,
    symptoms: true,
    disposition: true,
    isChecked: true,
    checkedBy: true,
    isAutoFill: true,  // 添加 isAutoFill 字段，支持更新自动填充标记
  })
  .partial();

// === Auto Fill Rule Schemas ===
export const insertAutoFillRuleSchema = createCoercedInsertSchema(autoFillRules).pick({
  name: true,
  year: true,
  classIds: true,
  morningTime: true,
  noonTime: true,
  eveningTime: true,
  dates: true,
  status: true,
  createdBy: true,
});

export const updateAutoFillRuleSchema = createCoercedInsertSchema(autoFillRules)
  .pick({
    name: true,
    year: true,
    classIds: true,
    morningTime: true,
    noonTime: true,
    eveningTime: true,
    dates: true,
    status: true,
  })
  .partial();

// === Auto Export Rule Schemas ===
export const insertAutoExportRuleSchema = createCoercedInsertSchema(autoExportRules).pick({
  name: true,
  exportType: true,
  format: true,
  frequency: true,
  exportTime: true,
  dateRange: true,
  year: true,
  classIds: true,
  exportFormat: true,
  status: true,
  createdBy: true,
});

export const updateAutoExportRuleSchema = createCoercedInsertSchema(autoExportRules)
  .pick({
    name: true,
    exportType: true,
    format: true,
    frequency: true,
    exportTime: true,
    dateRange: true,
    year: true,
    classIds: true,
    exportFormat: true,
    status: true,
  })
  .partial();

// === Notification Schemas ===
export const insertNotificationSchema = createCoercedInsertSchema(notifications).pick({
  type: true,
  message: true,
  createdBy: true,
  expiresAt: true,
});

// === System Setting Schemas ===
export const insertSystemSettingSchema = createCoercedInsertSchema(systemSettings).pick({
  key: true,
  value: true,
  description: true,
});

export const updateSystemSettingSchema = createCoercedInsertSchema(systemSettings)
  .pick({
    value: true,
    description: true,
  })
  .partial();

// TypeScript types
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type UpdateUser = z.infer<typeof updateUserSchema>;

export type Class = typeof classes.$inferSelect;
export type InsertClass = z.infer<typeof insertClassSchema>;
export type UpdateClass = z.infer<typeof updateClassSchema>;

export type Student = typeof students.$inferSelect;
export type InsertStudent = z.infer<typeof insertStudentSchema>;
export type UpdateStudent = z.infer<typeof updateStudentSchema>;

export type HealthRecord = typeof healthRecords.$inferSelect;
export type InsertHealthRecord = z.infer<typeof insertHealthRecordSchema>;
export type UpdateHealthRecord = z.infer<typeof updateHealthRecordSchema>;

export type AutoFillRule = typeof autoFillRules.$inferSelect;
export type InsertAutoFillRule = z.infer<typeof insertAutoFillRuleSchema>;
export type UpdateAutoFillRule = z.infer<typeof updateAutoFillRuleSchema>;

export type AutoExportRule = typeof autoExportRules.$inferSelect;
export type InsertAutoExportRule = z.infer<typeof insertAutoExportRuleSchema>;
export type UpdateAutoExportRule = z.infer<typeof updateAutoExportRuleSchema>;

export type Notification = typeof notifications.$inferSelect;
export type InsertNotification = z.infer<typeof insertNotificationSchema>;

export type SystemSetting = typeof systemSettings.$inferSelect;
export type InsertSystemSetting = z.infer<typeof insertSystemSettingSchema>;
export type UpdateSystemSetting = z.infer<typeof updateSystemSettingSchema>;
