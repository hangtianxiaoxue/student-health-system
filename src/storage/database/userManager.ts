import { eq, and, SQL, like, or } from "drizzle-orm";
import { getDb } from "coze-coding-dev-sdk";
import { users, insertUserSchema, updateUserSchema } from "./shared/schema";
import type { User, InsertUser, UpdateUser } from "./shared/schema";
import { hashPassword } from "@/lib/auth";

export class UserManager {
  async createUser(data: InsertUser): Promise<User> {
    const db = await getDb();
    // 密码加密
    const hashedPassword = await hashPassword(data.password);
    const validated = insertUserSchema.parse({
      ...data,
      password: hashedPassword,
    });
    const [user] = await db.insert(users).values(validated).returning();
    return user;
  }

  async getUsers(options: {
    skip?: number;
    limit?: number;
    filters?: Partial<Pick<User, "id" | "username" | "role" | "isActive">>;
  } = {}): Promise<User[]> {
    const { skip = 0, limit = 100, filters = {} } = options;
    const db = await getDb();

    const conditions: SQL[] = [];
    if (filters.id !== undefined) {
      conditions.push(eq(users.id, filters.id));
    }
    if (filters.username !== undefined) {
      conditions.push(eq(users.username, filters.username));
    }
    if (filters.role !== undefined) {
      conditions.push(eq(users.role, filters.role));
    }
    if (filters.isActive !== undefined) {
      conditions.push(eq(users.isActive, filters.isActive));
    }

    if (conditions.length > 0) {
      return db
        .select()
        .from(users)
        .where(and(...conditions))
        .limit(limit)
        .offset(skip);
    }

    return db.select().from(users).limit(limit).offset(skip);
  }

  async getUserById(id: string): Promise<User | null> {
    const db = await getDb();
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || null;
  }

  async getUserByUsername(username: string): Promise<User | null> {
    const db = await getDb();
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.username, username));
    return user || null;
  }

  async updateUser(id: string, data: UpdateUser): Promise<User | null> {
    const db = await getDb();
    let validated = updateUserSchema.parse(data);

    // 如果更新密码，需要加密
    if (validated.password) {
      validated = {
        ...validated,
        password: await hashPassword(validated.password),
      };
    }

    const [user] = await db
      .update(users)
      .set({ ...validated, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return user || null;
  }

  async deleteUser(id: string): Promise<boolean> {
    const db = await getDb();
    const result = await db.delete(users).where(eq(users.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  async getUsersByRole(role: string): Promise<User[]> {
    const db = await getDb();
    return db.select().from(users).where(eq(users.role, role));
  }

  async getTeachers(): Promise<User[]> {
    return this.getUsersByRole("teacher");
  }

  async getTeachersByClass(classId: string): Promise<User[]> {
    const db = await getDb();
    return db
      .select()
      .from(users)
      .where(and(eq(users.role, "teacher"), eq(users.classId, classId)));
  }

  async getUserOptions(): Promise<{ id: string; name: string; username: string }[]> {
    const db = await getDb();
    return db
      .select({
        id: users.id,
        name: users.name,
        username: users.username,
      })
      .from(users)
      .orderBy(users.name);
  }

  async searchUsers(
    keyword: string,
    limit: number = 20
  ): Promise<User[]> {
    const db = await getDb();
    return db
      .select()
      .from(users)
      .where(
        or(
          like(users.name, `%${keyword}%`),
          like(users.username, `%${keyword}%`)
        )
      )
      .limit(limit);
  }
}

export const userManager = new UserManager();
