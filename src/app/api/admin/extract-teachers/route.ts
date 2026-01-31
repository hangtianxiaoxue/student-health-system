import { NextRequest, NextResponse } from 'next/server';
import { studentManager, classManager } from '@/storage/database';
import { getSession } from '@/lib/session';

export async function GET(request: NextRequest) {
  try {
    const user = await getSession();
    
    if (!user) {
      return NextResponse.json(
        { success: false, error: '未登录' },
        { status: 401 }
      );
    }

    // 只有校医可以提取班主任信息
    if (user.role !== 'doctor') {
      return NextResponse.json(
        { success: false, error: '权限不足，只有校医可以提取班主任信息' },
        { status: 403 }
      );
    }

    // 获取所有学生
    const students = await studentManager.getStudents({ limit: 10000 });
    const classes = await classManager.getAllClasses();

    // 创建班级名称到班级ID的映射
    const classNameToIdMap = new Map<string, string>();
    classes.forEach(c => {
      classNameToIdMap.set(c.name, c.id);
    });

    // 提取班主任信息（去重）
    const teacherMap = new Map<string, { name: string; phone: string; className: string; classId: string }>();

    students.forEach(student => {
      const { headTeacherName, headTeacherPhone, classId } = student;
      if (headTeacherName && headTeacherPhone && classId) {
        // 学生数据中的classId可能是班级名称或实际的班级ID
        // 先尝试作为班级名称查找
        const actualClassId = classNameToIdMap.get(classId) || classId;
        const classData = classes.find(c => c.id === actualClassId);
        const className = classData?.name || classId;
        
        // 使用班主任姓名作为唯一键
        const key = `${headTeacherName}_${headTeacherPhone}`;
        if (!teacherMap.has(key)) {
          teacherMap.set(key, {
            name: headTeacherName,
            phone: headTeacherPhone,
            className,
            classId: actualClassId, // 使用正确的班级ID
          });
        }
      }
    });

    const teachers = Array.from(teacherMap.values());

    return NextResponse.json({
      success: true,
      count: teachers.length,
      data: teachers,
    });
  } catch (error) {
    console.error('Extract teachers error:', error);
    return NextResponse.json(
      { success: false, error: '提取班主任信息失败' },
      { status: 500 }
    );
  }
}
