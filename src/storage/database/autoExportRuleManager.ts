import { eq, and, SQL, like } from "drizzle-orm";
import { getDb } from "coze-coding-dev-sdk";
import {
  autoExportRules,
  insertAutoExportRuleSchema,
  updateAutoExportRuleSchema,
  autoExportHistory,
} from "./shared/schema";
import type {
  AutoExportRule,
  InsertAutoExportRule,
  UpdateAutoExportRule,
} from "./shared/schema";

export class AutoExportRuleManager {
  async createAutoExportRule(data: InsertAutoExportRule): Promise<AutoExportRule> {
    const db = await getDb();
    const validated = insertAutoExportRuleSchema.parse(data);
    const [rule] = await db.insert(autoExportRules).values(validated).returning();
    return rule;
  }

  async getAutoExportRules(options: {
    skip?: number;
    limit?: number;
    filters?: Partial<Pick<AutoExportRule, "id" | "status" | "createdBy">>;
  } = {}): Promise<AutoExportRule[]> {
    const { skip = 0, limit = 100, filters = {} } = options;
    const db = await getDb();

    const conditions: SQL[] = [];
    if (filters.id !== undefined) {
      conditions.push(eq(autoExportRules.id, filters.id));
    }
    if (filters.status !== undefined) {
      conditions.push(eq(autoExportRules.status, filters.status));
    }
    if (filters.createdBy !== undefined && filters.createdBy !== null) {
      conditions.push(eq(autoExportRules.createdBy, filters.createdBy));
    }

    if (conditions.length > 0) {
      return db
        .select()
        .from(autoExportRules)
        .where(and(...conditions))
        .orderBy(autoExportRules.createdAt)
        .limit(limit)
        .offset(skip);
    }

    return db
      .select()
      .from(autoExportRules)
      .orderBy(autoExportRules.createdAt)
      .limit(limit)
      .offset(skip);
  }

  async getActiveRules(): Promise<AutoExportRule[]> {
    const db = await getDb();
    return db
      .select()
      .from(autoExportRules)
      .where(eq(autoExportRules.status, "active"))
      .orderBy(autoExportRules.createdAt);
  }

  async getAutoExportRuleById(id: string): Promise<AutoExportRule | null> {
    const db = await getDb();
    const [rule] = await db.select().from(autoExportRules).where(eq(autoExportRules.id, id));
    return rule || null;
  }

  async updateAutoExportRule(id: string, data: UpdateAutoExportRule): Promise<AutoExportRule | null> {
    const db = await getDb();
    const validated = updateAutoExportRuleSchema.parse(data);
    const [rule] = await db
      .update(autoExportRules)
      .set({ ...validated, updatedAt: new Date() })
      .where(eq(autoExportRules.id, id))
      .returning();
    return rule || null;
  }

  async deleteAutoExportRule(id: string): Promise<boolean> {
    const db = await getDb();
    const result = await db.delete(autoExportRules).where(eq(autoExportRules.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  async activateRule(id: string): Promise<AutoExportRule | null> {
    return this.updateAutoExportRule(id, { status: "active" });
  }

  async deactivateRule(id: string): Promise<AutoExportRule | null> {
    return this.updateAutoExportRule(id, { status: "inactive" });
  }

  async addExportHistory(
    ruleId: string,
    exportedDate: Date,
    filePath: string,
    recordCount: number
  ) {
    const db = await getDb();
    const [history] = await db
      .insert(autoExportHistory)
      .values({
        ruleId,
        exportedDate,
        filePath,
        recordCount,
        createdAt: new Date(),
      })
      .returning();
    return history;
  }

  async getExportHistory(ruleId?: string, limit: number = 50) {
    const db = await getDb();
    if (ruleId) {
      return db
        .select()
        .from(autoExportHistory)
        .where(eq(autoExportHistory.ruleId, ruleId))
        .orderBy(autoExportHistory.exportedDate)
        .limit(limit);
    }
    return db
      .select()
      .from(autoExportHistory)
      .orderBy(autoExportHistory.exportedDate)
      .limit(limit);
  }

  async searchRules(
    keyword: string,
    limit: number = 20
  ): Promise<AutoExportRule[]> {
    const db = await getDb();
    return db
      .select()
      .from(autoExportRules)
      .where(like(autoExportRules.name, `%${keyword}%`))
      .limit(limit);
  }
}

export const autoExportRuleManager = new AutoExportRuleManager();
