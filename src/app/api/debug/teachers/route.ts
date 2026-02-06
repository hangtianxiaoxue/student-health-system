import { NextRequest, NextResponse } from 'next/server';
import { userManager, studentManager } from '@/storage/database';
import { getSession } from '@/lib/session';

/**
 * 调试API - 查看班主任信息
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getSession();
    
    if (!user || user.role !== 'doctor') {
      return NextResponse.json(
        { success: false, error: '权限不足' },
        { status: 403 }
      );
    }

    // 获取所有teacher角色用户
    const teachers = await userManager.getTeachers();
    
    // 获取学生数据中的班主任信息
    const students = await studentManager.getStudents({ limit: 10000 });
    const teacherMap = new Map<string, { name: string; phone: string; count: number }>();
    
    students.forEach(student => {
      const key = `${student.headTeacherName}_${student.headTeacherPhone}`;
      if (!teacherMap.has(key)) {
        teacherMap.set(key, {
          name: student.headTeacherName,
          phone: student.headTeacherPhone,
          count: 1,
        });
      } else {
        const t = teacherMap.get(key)!;
        t.count++;
      }
    });
    
    const teachersFromStudents = Array.from(teacherMap.values());

    return NextResponse.json({
      success: true,
      data: {
        users: teachers.map(t => ({
          username: t.username,
          name: t.name,
          phone: t.phone,
          classId: t.classId,
          role: t.role,
        })),
        fromStudents: teachersFromStudents,
        summary: {
          userCount: teachers.length,
          studentDataCount: teachersFromStudents.length,
        },
      },
    });
  } catch (error) {
    console.error('Debug teachers error:', error);
    return NextResponse.json(
      { success: false, error: '调试失败：' + (error as Error).message },
      { status: 500 }
    );
  }
}
