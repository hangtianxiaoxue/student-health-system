import { eq, and, SQL, like, or } from "drizzle-orm";
import { getDb } from "coze-coding-dev-sdk";
import { classes, insertClassSchema, updateClassSchema } from "./shared/schema";
import type { Class, InsertClass, UpdateClass } from "./shared/schema";

export class ClassManager {
  async createClass(data: InsertClass): Promise<Class> {
    const db = await getDb();
    const validated = insertClassSchema.parse(data);
    const [cls] = await db.insert(classes).values(validated).returning();
    return cls;
  }

  async getClasses(options: {
    skip?: number;
    limit?: number;
    filters?: Partial<Pick<Class, "id" | "name" | "grade">>;
  } = {}): Promise<Class[]> {
    const { skip = 0, limit = 100, filters = {} } = options;
    const db = await getDb();

    const conditions: SQL[] = [];
    if (filters.id !== undefined) {
      conditions.push(eq(classes.id, filters.id));
    }
    if (filters.name !== undefined) {
      conditions.push(eq(classes.name, filters.name));
    }
    if (filters.grade !== undefined && filters.grade !== null) {
      conditions.push(eq(classes.grade, filters.grade));
    }

    if (conditions.length > 0) {
      return db
        .select()
        .from(classes)
        .where(and(...conditions))
        .limit(limit)
        .offset(skip);
    }

    return db.select().from(classes).limit(limit).offset(skip);
  }

  async getClassById(id: string): Promise<Class | null> {
    const db = await getDb();
    const [cls] = await db.select().from(classes).where(eq(classes.id, id));
    return cls || null;
  }

  async getClassByName(name: string): Promise<Class | null> {
    const db = await getDb();
    const [cls] = await db.select().from(classes).where(eq(classes.name, name));
    return cls || null;
  }

  async updateClass(id: string, data: UpdateClass): Promise<Class | null> {
    const db = await getDb();
    const validated = updateClassSchema.parse(data);
    const [cls] = await db
      .update(classes)
      .set(validated)
      .where(eq(classes.id, id))
      .returning();
    return cls || null;
  }

  async deleteClass(id: string): Promise<boolean> {
    const db = await getDb();
    const result = await db.delete(classes).where(eq(classes.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  async getClassOptions(): Promise<{ id: string; name: string; grade: string | null }[]> {
    const db = await getDb();
    return db
      .select({
        id: classes.id,
        name: classes.name,
        grade: classes.grade,
      })
      .from(classes)
      .orderBy(classes.name);
  }

  async getAllClasses(): Promise<Class[]> {
    const db = await getDb();
    return db.select().from(classes);
  }

  async searchClasses(
    keyword: string,
    limit: number = 20
  ): Promise<Class[]> {
    const db = await getDb();
    return db
      .select()
      .from(classes)
      .where(like(classes.name, `%${keyword}%`))
      .limit(limit);
  }
}

export const classManager = new ClassManager();
