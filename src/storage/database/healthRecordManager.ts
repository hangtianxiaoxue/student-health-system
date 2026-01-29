import { eq, and, SQL, like, or, gte, lte, inArray, sql } from "drizzle-orm";
import { getDb } from "coze-coding-dev-sdk";
import { healthRecords, insertHealthRecordSchema, updateHealthRecordSchema } from "./shared/schema";
import type { HealthRecord, InsertHealthRecord, UpdateHealthRecord } from "./shared/schema";

export class HealthRecordManager {
  async createHealthRecord(data: InsertHealthRecord): Promise<HealthRecord> {
    const db = await getDb();
    const validated = insertHealthRecordSchema.parse(data);
    const [record] = await db.insert(healthRecords).values(validated).returning();
    return record;
  }

  async batchCreateHealthRecords(data: InsertHealthRecord[]): Promise<HealthRecord[]> {
    const db = await getDb();
    const validated = data.map((item) => insertHealthRecordSchema.parse(item));
    const result = await db.insert(healthRecords).values(validated).returning();
    return result;
  }

  async getHealthRecords(options: {
    skip?: number;
    limit?: number;
    filters?: Partial<
      Pick<HealthRecord, "id" | "studentId" | "date" | "checkType" | "healthStatus" | "checkedBy">
    > & {
      dateRange?: { start: Date; end: Date };
      studentIds?: string[];
      checkTypes?: string[];
    };
  } = {}): Promise<HealthRecord[]> {
    const { skip = 0, limit = 100, filters = {} } = options;
    const db = await getDb();

    const conditions: SQL[] = [];
    if (filters.id !== undefined) {
      conditions.push(eq(healthRecords.id, filters.id));
    }
    if (filters.studentId !== undefined) {
      conditions.push(eq(healthRecords.studentId, filters.studentId));
    }
    if (filters.studentIds && filters.studentIds.length > 0) {
      conditions.push(inArray(healthRecords.studentId, filters.studentIds));
    }
    if (filters.checkType !== undefined) {
      conditions.push(eq(healthRecords.checkType, filters.checkType));
    }
    if (filters.checkTypes && filters.checkTypes.length > 0) {
      conditions.push(inArray(healthRecords.checkType, filters.checkTypes));
    }
    if (filters.healthStatus !== undefined) {
      conditions.push(eq(healthRecords.healthStatus, filters.healthStatus));
    }
    if (filters.checkedBy !== undefined && filters.checkedBy !== null) {
      conditions.push(eq(healthRecords.checkedBy, filters.checkedBy));
    }
    if (filters.date) {
      conditions.push(eq(healthRecords.date, filters.date));
    }
    if (filters.dateRange) {
      conditions.push(
        gte(healthRecords.date, filters.dateRange.start),
        lte(healthRecords.date, filters.dateRange.end)
      );
    }

    if (conditions.length > 0) {
      return db
        .select()
        .from(healthRecords)
        .where(and(...conditions))
        .orderBy(healthRecords.date, healthRecords.checkType)
        .limit(limit)
        .offset(skip);
    }

    return db.select().from(healthRecords).orderBy(healthRecords.date).limit(limit).offset(skip);
  }

  async getHealthRecordsByStudent(
    studentId: string,
    dateRange?: { start: Date; end: Date }
  ): Promise<HealthRecord[]> {
    const db = await getDb();
    const conditions: SQL[] = [eq(healthRecords.studentId, studentId)];
    
    if (dateRange) {
      conditions.push(
        gte(healthRecords.date, dateRange.start),
        lte(healthRecords.date, dateRange.end)
      );
    }

    return db
      .select()
      .from(healthRecords)
      .where(and(...conditions))
      .orderBy(healthRecords.date, healthRecords.checkType);
  }

  async getHealthRecordsByDate(date: Date, classId?: string): Promise<HealthRecord[]> {
    const db = await getDb();
    const conditions: SQL[] = [eq(healthRecords.date, date)];
    
    return db
      .select()
      .from(healthRecords)
      .where(and(...conditions))
      .orderBy(healthRecords.checkType);
  }

  async getHealthRecordById(id: string): Promise<HealthRecord | null> {
    const db = await getDb();
    const [record] = await db.select().from(healthRecords).where(eq(healthRecords.id, id));
    return record || null;
  }

  async updateHealthRecord(id: string, data: UpdateHealthRecord): Promise<HealthRecord | null> {
    const db = await getDb();
    const validated = updateHealthRecordSchema.parse(data);
    const [record] = await db
      .update(healthRecords)
      .set({ ...validated, updatedAt: new Date() })
      .where(eq(healthRecords.id, id))
      .returning();
    return record || null;
  }

  async batchUpdateHealthRecords(
    ids: string[],
    data: UpdateHealthRecord
  ): Promise<HealthRecord[]> {
    const db = await getDb();
    const validated = updateHealthRecordSchema.parse(data);
    const result = await db
      .update(healthRecords)
      .set({ ...validated, updatedAt: new Date() })
      .where(inArray(healthRecords.id, ids))
      .returning();
    return result;
  }

  async deleteHealthRecord(id: string): Promise<boolean> {
    const db = await getDb();
    const result = await db.delete(healthRecords).where(eq(healthRecords.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  async batchDeleteHealthRecords(ids: string[]): Promise<number> {
    const db = await getDb();
    const result = await db.delete(healthRecords).where(inArray(healthRecords.id, ids));
    return result.rowCount ?? 0;
  }

  async deleteAllHealthRecords(): Promise<number> {
    const db = await getDb();
    const result = await db.delete(healthRecords);
    return result.rowCount ?? 0;
  }

  async getAbnormalRecords(
    date: Date,
    checkType?: string,
    classId?: string
  ): Promise<HealthRecord[]> {
    const db = await getDb();
    const conditions: SQL[] = [
      eq(healthRecords.date, date),
      eq(healthRecords.healthStatus, "abnormal"),
    ];
    
    if (checkType) {
      conditions.push(eq(healthRecords.checkType, checkType));
    }

    return db
      .select()
      .from(healthRecords)
      .where(and(...conditions))
      .orderBy(healthRecords.checkType);
  }

  async getHealthRecordCount(): Promise<number> {
    const db = await getDb();
    const result = await db
      .select({ count: sql<number>`count(*)` })
      .from(healthRecords);
    return result[0]?.count ?? 0;
  }

  async getAbnormalRecordCount(date: Date): Promise<number> {
    const db = await getDb();
    const result = await db
      .select({ count: sql<number>`count(*)` })
      .from(healthRecords)
      .where(and(eq(healthRecords.date, date), eq(healthRecords.healthStatus, "abnormal")));
    return result[0]?.count ?? 0;
  }

  async getCompletionRate(date: Date): Promise<number> {
    const db = await getDb();
    const total = await db
      .select({ count: sql<number>`count(*)` })
      .from(healthRecords)
      .where(eq(healthRecords.date, date));
    const checked = await db
      .select({ count: sql<number>`count(*)` })
      .from(healthRecords)
      .where(and(eq(healthRecords.date, date), eq(healthRecords.isChecked, true)));
    
    const totalCount = total[0]?.count ?? 0;
    const checkedCount = checked[0]?.count ?? 0;
    
    return totalCount > 0 ? (checkedCount / totalCount) * 100 : 0;
  }

  async getTodayRecords(date: Date): Promise<{
    morningAbnormal: number;
    noonAbnormal: number;
    eveningAbnormal: number;
    totalRecords: number;
    completionRate: number;
  }> {
    const morningAbnormal = await this.getAbnormalRecords(date, "morning");
    const noonAbnormal = await this.getAbnormalRecords(date, "noon");
    const eveningAbnormal = await this.getAbnormalRecords(date, "evening");
    const totalRecords = await this.getHealthRecords({ filters: { date } });
    const completionRate = await this.getCompletionRate(date);

    return {
      morningAbnormal: morningAbnormal.length,
      noonAbnormal: noonAbnormal.length,
      eveningAbnormal: eveningAbnormal.length,
      totalRecords: totalRecords.length,
      completionRate,
    };
  }

  // 别名方法，用于兼容前端调用
  async getRecords(options?: Parameters<typeof this.getHealthRecords>[0]): Promise<HealthRecord[]> {
    return this.getHealthRecords(options);
  }

  async updateRecord(id: string, data: Partial<UpdateHealthRecord>): Promise<HealthRecord | null> {
    return this.updateHealthRecord(id, data);
  }
}

export const healthRecordManager = new HealthRecordManager();
