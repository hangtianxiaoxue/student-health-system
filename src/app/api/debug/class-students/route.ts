import { NextRequest, NextResponse } from 'next/server';
import { studentManager, classManager } from '@/storage/database';
import { getSession } from '@/lib/session';

/**
 * 调试接口 - 检查班级和学生数据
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

    const { searchParams } = new URL(request.url);
    const classId = searchParams.get('classId');

    // 获取所有班级
    const allClasses = await classManager.getAllClasses();

    // 获取所有学生（采样100条）
    const allStudents = await studentManager.getStudents({ limit: 1000000 });

    // 计算每个班级的学生数量
    const classStats = allClasses.map(cls => {
      const students = allStudents.filter(s => s.classId === cls.id);
      return {
        id: cls.id,
        name: cls.name,
        studentCount: students.length,
        students: students.slice(0, 3).map(s => ({
          id: s.id,
          name: s.name,
          gender: s.gender,
        })),
      };
    });

    let targetClassStudents: Array<{ id: string; name: string; gender: string; guardianName: string; guardianPhone1: string; classId: string }> = [];
    if (classId) {
      targetClassStudents = allStudents.filter(s => s.classId === classId);
    }

    return NextResponse.json({
      success: true,
      data: {
        totalClasses: allClasses.length,
        totalStudents: allStudents.length,
        classStats,
        targetClass: classId ? {
          classId,
          studentCount: targetClassStudents.length,
          students: targetClassStudents.slice(0, 10).map(s => ({
            id: s.id,
            name: s.name,
            gender: s.gender,
            guardianName: s.guardianName,
          })),
        } : null,
      },
    });
  } catch (error) {
    console.error('Debug class students error:', error);
    return NextResponse.json(
      { success: false, error: '调试失败：' + (error as Error).message },
      { status: 500 }
    );
  }
}
