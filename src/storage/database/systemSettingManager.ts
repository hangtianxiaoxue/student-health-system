import { eq, and, SQL } from "drizzle-orm";
import { getDb } from "coze-coding-dev-sdk";
import { systemSettings, insertSystemSettingSchema, updateSystemSettingSchema } from "./shared/schema";
import type { SystemSetting, InsertSystemSetting, UpdateSystemSetting } from "./shared/schema";

export class SystemSettingManager {
  async createSystemSetting(data: InsertSystemSetting): Promise<SystemSetting> {
    const db = await getDb();
    const validated = insertSystemSettingSchema.parse(data);
    const [setting] = await db.insert(systemSettings).values(validated).returning();
    return setting;
  }

  async getSystemSettings(options: {
    skip?: number;
    limit?: number;
    filters?: Partial<Pick<SystemSetting, "id" | "key">>;
  } = {}): Promise<SystemSetting[]> {
    const { skip = 0, limit = 100, filters = {} } = options;
    const db = await getDb();

    const conditions: SQL[] = [];
    if (filters.id !== undefined) {
      conditions.push(eq(systemSettings.id, filters.id));
    }
    if (filters.key !== undefined) {
      conditions.push(eq(systemSettings.key, filters.key));
    }

    if (conditions.length > 0) {
      return db
        .select()
        .from(systemSettings)
        .where(and(...conditions))
        .limit(limit)
        .offset(skip);
    }

    return db.select().from(systemSettings).limit(limit).offset(skip);
  }

  async getSystemSettingByKey(key: string): Promise<SystemSetting | null> {
    const db = await getDb();
    const [setting] = await db.select().from(systemSettings).where(eq(systemSettings.key, key));
    return setting || null;
  }

  async getSystemSettingValue<T = any>(key: string, defaultValue?: T): Promise<T | undefined> {
    const setting = await this.getSystemSettingByKey(key);
    if (setting) {
      return setting.value as T;
    }
    return defaultValue;
  }

  async updateSystemSetting(key: string, data: UpdateSystemSetting): Promise<SystemSetting | null> {
    const db = await getDb();
    const validated = updateSystemSettingSchema.parse(data);
    const [setting] = await db
      .update(systemSettings)
      .set({ ...validated, updatedAt: new Date() })
      .where(eq(systemSettings.key, key))
      .returning();
    return setting || null;
  }

  async setSystemSetting(key: string, value: any, description?: string): Promise<SystemSetting> {
    const existing = await this.getSystemSettingByKey(key);
    
    if (existing) {
      const updated = await this.updateSystemSetting(key, { value, description });
      return updated!;
    } else {
      return this.createSystemSetting({ key, value, description });
    }
  }

  async deleteSystemSetting(key: string): Promise<boolean> {
    const db = await getDb();
    const result = await db.delete(systemSettings).where(eq(systemSettings.key, key));
    return (result.rowCount ?? 0) > 0;
  }

  // 预设的系统设置键
  readonly KEYS = {
    MORNING_TIME: "morning_time",
    NOON_TIME: "noon_time",
    EVENING_TIME: "evening_time",
    SYNC_INTERVAL: "sync_interval",
    DATA_RETENTION_DAYS: "data_retention_days",
    OFFLINE_ENABLED: "offline_enabled",
  };

  async getDefaultCheckTimes(): Promise<{
    morning: string;
    noon: string;
    evening: string;
  }> {
    const morning = (await this.getSystemSettingValue<string>(this.KEYS.MORNING_TIME)) || "08:00";
    const noon = (await this.getSystemSettingValue<string>(this.KEYS.NOON_TIME)) || "12:00";
    const evening = (await this.getSystemSettingValue<string>(this.KEYS.EVENING_TIME)) || "16:30";
    
    return { morning, noon, evening };
  }

  async setDefaultCheckTimes(morning: string, noon: string, evening: string) {
    await Promise.all([
      this.setSystemSetting(this.KEYS.MORNING_TIME, morning, "晨检默认时间"),
      this.setSystemSetting(this.KEYS.NOON_TIME, noon, "午检默认时间"),
      this.setSystemSetting(this.KEYS.EVENING_TIME, evening, "晚检默认时间"),
    ]);
  }

  async getSyncInterval(): Promise<number> {
    return (await this.getSystemSettingValue<number>(this.KEYS.SYNC_INTERVAL)) || 300; // 默认5分钟
  }

  async setSyncInterval(interval: number) {
    await this.setSystemSetting(this.KEYS.SYNC_INTERVAL, interval, "同步间隔（秒）");
  }

  async getDataRetentionDays(): Promise<number> {
    return (await this.getSystemSettingValue<number>(this.KEYS.DATA_RETENTION_DAYS)) || 365; // 默认365天
  }

  async setDataRetentionDays(days: number) {
    await this.setSystemSetting(this.KEYS.DATA_RETENTION_DAYS, days, "数据保留天数");
  }

  async isOfflineEnabled(): Promise<boolean> {
    return (await this.getSystemSettingValue<boolean>(this.KEYS.OFFLINE_ENABLED)) || false;
  }

  async setOfflineEnabled(enabled: boolean) {
    await this.setSystemSetting(this.KEYS.OFFLINE_ENABLED, enabled, "是否启用离线功能");
  }
}

export const systemSettingManager = new SystemSettingManager();
