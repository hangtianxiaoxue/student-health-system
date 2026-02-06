import { NextRequest, NextResponse } from 'next/server';
import { userManager, classManager, studentManager } from '@/storage/database';
import { getSession } from '@/lib/session';

export async function POST(request: NextRequest) {
  try {
    const user = await getSession();

    if (!user) {
      return NextResponse.json(
        { success: false, error: '未登录' },
        { status: 401 }
      );
    }

    // 只有校医可以修改班主任信息
    if (user.role !== 'doctor') {
      return NextResponse.json(
        { success: false, error: '权限不足，只有校医可以修改班主任信息' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { oldName, oldPhone, oldClassId, newInfo } = body;

    if (!oldName || !oldPhone || !oldClassId || !newInfo) {
      return NextResponse.json(
        { success: false, error: '请提供完整的参数' },
        { status: 400 }
      );
    }

    const { name, phone, className, classId } = newInfo;

    if (!name || !phone || !className || !classId) {
      return NextResponse.json(
        { success: false, error: '请提供完整的班主任信息' },
        { status: 400 }
      );
    }

    // 查找班级
    const classData = await classManager.getClassByName(className);
    if (!classData) {
      return NextResponse.json(
        { success: false, error: `班级 "${className}" 不存在` },
        { status: 400 }
      );
    }

    // 验证班级ID是否匹配
    if (classData.id !== classId) {
      return NextResponse.json(
        { success: false, error: '班级信息不匹配' },
        { status: 400 }
      );
    }

    // 更新学生数据中的班主任信息
    // 获取所有属于旧班级的学生
    const students = await studentManager.getStudents({
      filters: { classId: oldClassId },
    });

    let updatedCount = 0;
    for (const student of students) {
      // 只更新匹配旧班主任信息的学生
      if (student.headTeacherName === oldName && student.headTeacherPhone === oldPhone) {
        await studentManager.updateStudent(student.id, {
          headTeacherName: name,
          headTeacherPhone: phone,
          classId: classId, // 更新班级ID（如果改变了班级）
        });
        updatedCount++;
      }
    }

    if (updatedCount === 0) {
      return NextResponse.json(
        { success: false, error: '没有找到匹配的学生记录' },
        { status: 404 }
      );
    }

    // 如果该班主任已有账号，尝试更新账号信息
    const existingUser = await userManager.getUserByUsername(oldName);
    if (existingUser) {
      try {
        await userManager.updateUser(existingUser.id, {
          name,
          phone,
          classId: classId,
        });

        // 如果修改了姓名，需要同时更新username（登录名）
        if (name !== oldName) {
          const { getDb } = await import('coze-coding-dev-sdk');
          const { users } = await import('@/storage/database/shared/schema');
          const { eq } = await import('drizzle-orm');
          const db = await getDb();
          await db
            .update(users)
            .set({ username: name, updatedAt: new Date() })
            .where(eq(users.id, existingUser.id));
        }
      } catch (error) {
        console.error('Update user account error:', error);
        // 账号更新失败不影响学生数据的更新
      }
    }

    return NextResponse.json({
      success: true,
      message: `班主任信息更新成功，共更新 ${updatedCount} 条学生记录`,
      updatedCount,
      userUpdated: existingUser !== null,
    });
  } catch (error) {
    console.error('Update teacher error:', error);
    return NextResponse.json(
      { success: false, error: '更新班主任信息失败：' + (error as Error).message },
      { status: 500 }
    );
  }
}
