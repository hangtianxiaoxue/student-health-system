import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/session';
import { studentManager, healthRecordManager, classManager } from '@/storage/database';
import { getDb } from 'coze-coding-dev-sdk';
import { students, healthRecords, classes } from '@/storage/database/shared/schema';
import { eq, and, sql, count } from 'drizzle-orm';

/**
 * 获取系统概览数据
 * 包含：学生统计、班级统计、班主任信息、今日检查情况
 */
export async function GET(request: NextRequest) {
  try {
    // 验证用户session
    const user = await getSession(request);

    if (!user) {
      console.log('Overview API - Session verification failed');
      return NextResponse.json(
        { success: false, error: '请先登录' },
        { status: 401 }
      );
    }

    console.log('Overview API - User authenticated:', user.username, user.role);

    const db = await getDb();

    // 1. 查询学生总数
    const allStudents = await studentManager.getStudents({ limit: 100000 });
    const totalStudents = allStudents.length;

    console.log('Overview API - Total students:', totalStudents);

    // 2. 查询所有班级信息
    const allClasses = await classManager.getClasses();
    console.log('Overview API - Total classes in DB:', allClasses.length);

    // 3. 建立classId到className的映射
    const classIdToNameMap = new Map<string, string>();
    allClasses.forEach(cls => {
      classIdToNameMap.set(cls.id, cls.name);
    });
    console.log('Overview API - Class map created');

    // 4. 统计实际使用的班级数（根据学生的classId去重）
    const uniqueClassIds = new Set(allStudents.map(s => s.classId));
    const totalClasses = uniqueClassIds.size;
    console.log('Overview API - Unique class IDs:', totalClasses);

    // 5. 获取今日日期（使用date字段）
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    // 6. 查询所有今日健康记录
    const allRecords = await healthRecordManager.getHealthRecords({
      limit: 100000,
      filters: {
        dateRange: { start: today, end: tomorrow }
      }
    });

    console.log('Overview API - Today records:', allRecords.length);
    
    // 6.5 过滤出属于当前学生的记录（防止历史学生记录影响计算）
    const currentStudentIds = new Set(allStudents.map(s => s.id));
    const todayRecords = allRecords.filter(r => currentStudentIds.has(r.studentId));
    
    console.log('Overview API - Filtered today records (current students only):', todayRecords.length);
    console.log('Overview API - Total students:', totalStudents);

    // 7. 统计今日异常数
    const todayAbnormal = todayRecords.filter(
      r => r.healthStatus === 'abnormal'
    ).length;

    // 7.5 统计今日事假数
    const todayLeave = todayRecords.filter(
      r => r.healthStatus === 'leave'
    ).length;

    // 8. 计算完成率（每人每天可能有3条记录：晨检、午检、晚检）
    const totalRecords = todayRecords.length;
    const expectedRecords = totalStudents * 3;
    const completionRate = totalStudents > 0 && expectedRecords > 0
      ? Math.min(100, Math.round((totalRecords / expectedRecords) * 100))
      : 0;

    // 9. 提取班主任信息（从学生表中，按班级分组）
    const teacherMap = new Map<string, {
      name: string;
      phone: string;
      classId: string;
      className: string;
      studentCount: number;
    }>();

    allStudents.forEach(student => {
      if (student.headTeacherName && student.headTeacherName.trim() !== '') {
        const classId = student.classId || 'unassigned';
        const className = classIdToNameMap.get(classId) || '未知班级';

        const key = `${student.headTeacherName}-${classId}`;
        if (!teacherMap.has(key)) {
          teacherMap.set(key, {
            name: student.headTeacherName,
            phone: student.headTeacherPhone || '未提供',
            classId,
            className,
            studentCount: 0,
          });
        }
        teacherMap.get(key)!.studentCount++;
      }
    });

    console.log('Overview API - Teachers found:', teacherMap.size);

    // 10. 为每个班主任补充今日统计数据
    const teachers = Array.from(teacherMap.values()).map(teacher => {
      // 获取该班级的所有学生ID
      const classStudentIds = allStudents
        .filter(s => s.classId === teacher.classId)
        .map(s => s.id);

      // 查询该班级今日记录（使用过滤后的todayRecords）
      const classRecords = todayRecords.filter(r =>
        classStudentIds.includes(r.studentId)
      );

      // 统计异常数
      const todayAbnormalForClass = classRecords.filter(r =>
        r.healthStatus === 'abnormal'
      ).length;

      // 统计事假数
      const todayLeaveForClass = classRecords.filter(r =>
        r.healthStatus === 'leave'
      ).length;

      // 计算完成率
      const classCompletionRate = teacher.studentCount > 0
        ? Math.min(100, Math.round((classRecords.length / (teacher.studentCount * 3)) * 100))
        : 0;

      return {
        id: `${teacher.name}-${teacher.classId}`,
        name: teacher.name,
        classId: teacher.classId,
        className: teacher.className,
        phone: teacher.phone,
        studentCount: teacher.studentCount,
        todayAbnormal: todayAbnormalForClass,
        todayLeave: todayLeaveForClass,
        completionRate: classCompletionRate,
      };
    });

    const response = {
      success: true,
      data: {
        stats: {
          totalStudents,
          todayAbnormal,
          todayLeave,
          completionRate,
          totalClasses,
          totalTeachers: teachers.length,
        },
        teachers,
      },
    };

    console.log('Overview API - Data loaded successfully');
    console.log('Overview API - Stats:', response.data.stats);
    return NextResponse.json(response);

  } catch (error) {
    console.error('Overview API - Error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : '获取概览数据失败',
      },
      { status: 500 }
    );
  }
}
