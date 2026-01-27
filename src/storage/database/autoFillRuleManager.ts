import { eq, and, SQL, like } from "drizzle-orm";
import { getDb } from "coze-coding-dev-sdk";
import {
  autoFillRules,
  insertAutoFillRuleSchema,
  updateAutoFillRuleSchema,
  autoFillHistory,
} from "./shared/schema";
import type {
  AutoFillRule,
  InsertAutoFillRule,
  UpdateAutoFillRule,
} from "./shared/schema";

export class AutoFillRuleManager {
  async createAutoFillRule(data: InsertAutoFillRule): Promise<AutoFillRule> {
    const db = await getDb();
    const validated = insertAutoFillRuleSchema.parse(data);
    const [rule] = await db.insert(autoFillRules).values(validated).returning();
    return rule;
  }

  async getAutoFillRules(options: {
    skip?: number;
    limit?: number;
    filters?: Partial<
      Pick<AutoFillRule, "id" | "year" | "status" | "createdBy">
    >;
  } = {}): Promise<AutoFillRule[]> {
    const { skip = 0, limit = 100, filters = {} } = options;
    const db = await getDb();

    const conditions: SQL[] = [];
    if (filters.id !== undefined) {
      conditions.push(eq(autoFillRules.id, filters.id));
    }
    if (filters.year !== undefined) {
      conditions.push(eq(autoFillRules.year, filters.year));
    }
    if (filters.status !== undefined) {
      conditions.push(eq(autoFillRules.status, filters.status));
    }
    if (filters.createdBy !== undefined && filters.createdBy !== null) {
      conditions.push(eq(autoFillRules.createdBy, filters.createdBy));
    }

    if (conditions.length > 0) {
      return db
        .select()
        .from(autoFillRules)
        .where(and(...conditions))
        .orderBy(autoFillRules.createdAt)
        .limit(limit)
        .offset(skip);
    }

    return db
      .select()
      .from(autoFillRules)
      .orderBy(autoFillRules.createdAt)
      .limit(limit)
      .offset(skip);
  }

  async getActiveRules(): Promise<AutoFillRule[]> {
    const db = await getDb();
    return db
      .select()
      .from(autoFillRules)
      .where(eq(autoFillRules.status, "active"))
      .orderBy(autoFillRules.createdAt);
  }

  async getAutoFillRuleById(id: string): Promise<AutoFillRule | null> {
    const db = await getDb();
    const [rule] = await db.select().from(autoFillRules).where(eq(autoFillRules.id, id));
    return rule || null;
  }

  async updateAutoFillRule(id: string, data: UpdateAutoFillRule): Promise<AutoFillRule | null> {
    const db = await getDb();
    const validated = updateAutoFillRuleSchema.parse(data);
    const [rule] = await db
      .update(autoFillRules)
      .set({ ...validated, updatedAt: new Date() })
      .where(eq(autoFillRules.id, id))
      .returning();
    return rule || null;
  }

  async deleteAutoFillRule(id: string): Promise<boolean> {
    const db = await getDb();
    const result = await db.delete(autoFillRules).where(eq(autoFillRules.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  async activateRule(id: string): Promise<AutoFillRule | null> {
    return this.updateAutoFillRule(id, { status: "active" });
  }

  async deactivateRule(id: string): Promise<AutoFillRule | null> {
    return this.updateAutoFillRule(id, { status: "inactive" });
  }

  async addFillHistory(ruleId: string, filledDate: Date, affectedCount: number) {
    const db = await getDb();
    const [history] = await db
      .insert(autoFillHistory)
      .values({
        ruleId,
        filledDate,
        affectedCount,
        createdAt: new Date(),
      })
      .returning();
    return history;
  }

  async getFillHistory(ruleId?: string, limit: number = 50) {
    const db = await getDb();
    if (ruleId) {
      return db
        .select()
        .from(autoFillHistory)
        .where(eq(autoFillHistory.ruleId, ruleId))
        .orderBy(autoFillHistory.filledDate)
        .limit(limit);
    }
    return db
      .select()
      .from(autoFillHistory)
      .orderBy(autoFillHistory.filledDate)
      .limit(limit);
  }

  async searchRules(
    keyword: string,
    limit: number = 20
  ): Promise<AutoFillRule[]> {
    const db = await getDb();
    return db
      .select()
      .from(autoFillRules)
      .where(like(autoFillRules.name, `%${keyword}%`))
      .limit(limit);
  }
}

export const autoFillRuleManager = new AutoFillRuleManager();
