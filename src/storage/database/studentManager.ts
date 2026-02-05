import { eq, and, SQL, like, or, inArray } from "drizzle-orm";
import { getDb } from "coze-coding-dev-sdk";
import { students, insertStudentSchema, updateStudentSchema } from "./shared/schema";
import type { Student, InsertStudent, UpdateStudent } from "./shared/schema";

export class StudentManager {
  async createStudent(data: InsertStudent): Promise<Student> {
    const db = await getDb();
    const validated = insertStudentSchema.parse(data);
    const [student] = await db.insert(students).values(validated).returning();
    return student;
  }

  async batchCreateStudents(data: InsertStudent[]): Promise<Student[]> {
    const db = await getDb();
    const validated = data.map((item) => insertStudentSchema.parse(item));
    const result = await db.insert(students).values(validated).returning();
    return result;
  }

  async getStudents(options: {
    skip?: number;
    limit?: number;
    filters?: Partial<Pick<Student, "id" | "name" | "gender" | "classId">>;
  } = {}): Promise<Student[]> {
    const { skip = 0, limit = 100, filters = {} } = options;
    const db = await getDb();

    const conditions: SQL[] = [];
    if (filters.id !== undefined) {
      conditions.push(eq(students.id, filters.id));
    }
    if (filters.name !== undefined) {
      conditions.push(eq(students.name, filters.name));
    }
    if (filters.gender !== undefined) {
      conditions.push(eq(students.gender, filters.gender));
    }
    if (filters.classId !== undefined) {
      conditions.push(eq(students.classId, filters.classId));
    }

    if (conditions.length > 0) {
      return db
        .select()
        .from(students)
        .where(and(...conditions))
        .limit(limit)
        .offset(skip);
    }

    return db.select().from(students).limit(limit).offset(skip);
  }

  async getStudentsByClass(classId: string): Promise<Student[]> {
    const db = await getDb();
    return db.select().from(students).where(eq(students.classId, classId));
  }

  async getStudentsByClasses(classIds: string[]): Promise<Student[]> {
    const db = await getDb();
    return db.select().from(students).where(inArray(students.classId, classIds));
  }

  async getStudentById(id: string): Promise<Student | null> {
    const db = await getDb();
    const [student] = await db.select().from(students).where(eq(students.id, id));
    return student || null;
  }

  async updateStudent(id: string, data: UpdateStudent): Promise<Student | null> {
    const db = await getDb();
    const validated = updateStudentSchema.parse(data);
    const [student] = await db
      .update(students)
      .set({ ...validated, updatedAt: new Date() })
      .where(eq(students.id, id))
      .returning();
    return student || null;
  }

  async batchUpdateStudents(
    ids: string[],
    data: UpdateStudent
  ): Promise<Student[]> {
    const db = await getDb();
    const validated = updateStudentSchema.parse(data);
    const result = await db
      .update(students)
      .set({ ...validated, updatedAt: new Date() })
      .where(inArray(students.id, ids))
      .returning();
    return result;
  }

  async deleteStudent(id: string): Promise<boolean> {
    const db = await getDb();
    const result = await db.delete(students).where(eq(students.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  async batchDeleteStudents(ids: string[]): Promise<number> {
    const db = await getDb();
    const result = await db.delete(students).where(inArray(students.id, ids));
    return result.rowCount ?? 0;
  }

  async searchStudents(
    keyword: string,
    classId?: string,
    limit: number = 20
  ): Promise<Student[]> {
    const db = await getDb();
    const conditions: SQL[] = [];
    
    const orCondition = or(
      like(students.name, `%${keyword}%`),
      like(students.guardianName, `%${keyword}%`)
    );
    if (orCondition) {
      conditions.push(orCondition);
    }
    
    if (classId) {
      conditions.push(eq(students.classId, classId));
    }

    return db.select().from(students).where(and(...conditions)).limit(limit);
  }

  async getStudentCount(): Promise<number> {
    const db = await getDb();
    const result = await db
      .select({ count: students.id })
      .from(students);
    return result.length;
  }

  async getStudentCountByClass(classId: string): Promise<number> {
    const db = await getDb();
    const result = await db
      .select({ count: students.id })
      .from(students)
      .where(eq(students.classId, classId));
    return result.length;
  }

  async deleteAllStudents(): Promise<number> {
    const db = await getDb();
    // 先删除所有学生的数据
    const result = await db.delete(students);
    return result.rowCount ?? 0;
  }
}

export const studentManager = new StudentManager();
