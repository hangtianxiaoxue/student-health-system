import { NextRequest, NextResponse } from 'next/server';
import { studentManager, classManager } from '@/storage/database';
import { getSession } from '@/lib/session';

export async function POST(request: NextRequest) {
  try {
    const user = await getSession(request);
    
    if (!user || user.role !== 'doctor') {
      return NextResponse.json(
        { success: false, error: '权限不足' },
        { status: 403 }
      );
    }

    // 获取所有学生
    const students = await studentManager.getStudents({ limit: 100000 });
    const classes = await classManager.getClasses({ limit: 1000 });

    // 创建班级名称到ID的映射
    const classNameToIdMap = new Map<string, string>();
    classes.forEach(cls => {
      classNameToIdMap.set(cls.name, cls.id);
    });

    let fixedCount = 0;
    let errors: string[] = [];

    // 遍历所有学生，修复classId
    for (const student of students) {
      // 检查classId是否是班级名称（不是UUID格式）
      if (student.classId && !student.classId.startsWith('class_')) {
        const correctClassId = classNameToIdMap.get(student.classId);
        
        if (correctClassId && correctClassId !== student.classId) {
          try {
            await studentManager.updateStudent(student.id, {
              classId: correctClassId,
            });
            fixedCount++;
            console.log(`Fixed student ${student.name}: ${student.classId} -> ${correctClassId}`);
          } catch (error) {
            errors.push(`修复学生 ${student.name} 失败: ${(error as Error).message}`);
          }
        }
      }
    }

    return NextResponse.json({
      success: true,
      message: `修复完成，共修复 ${fixedCount} 条学生数据`,
      fixedCount,
      errors: errors.length > 0 ? errors : undefined,
    });
  } catch (error) {
    console.error('Fix class IDs error:', error);
    return NextResponse.json(
      { success: false, error: '修复失败：' + (error as Error).message },
      { status: 500 }
    );
  }
}
