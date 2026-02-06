import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/session';
import { studentManager, healthRecordManager } from '@/storage/database';
import { getDb } from 'coze-coding-dev-sdk';
import { students, healthRecords } from '@/storage/database/shared/schema';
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

    // 2. 查询班级总数（根据className去重）
    const uniqueClasses = new Set(allStudents.map(s => s.className));
    const totalClasses = uniqueClasses.size;

    // 3. 获取今日日期（使用created_at字段）
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    // 4. 查询所有今日健康记录
    const allRecords = await healthRecordManager.getHealthRecords({
      limit: 100000,
      filters: {
        dateRange: { start: today, end: tomorrow }
      }
    });

    // 5. 统计今日异常数
    const abnormalStatuses = ['发热', '咳嗽', '其他异常'];
    const todayAbnormal = allRecords.filter(
      r => abnormalStatuses.includes(r.healthStatus)
    ).length;

    // 6. 计算完成率（每人每天可能有3条记录：晨检、午检、晚检）
    const totalRecords = allRecords.length;
    const completionRate = totalStudents > 0
      ? Math.round((totalRecords / (totalStudents * 3)) * 100)
      : 0;

    // 7. 提取班主任信息（从学生表中）
    const teacherMap = new Map<string, {
      name: string;
      phone: string;
      className: string;
      studentCount: number;
    }>();

    allStudents.forEach(student => {
      if (student.headTeacherName && student.headTeacherName.trim() !== '') {
        const key = `${student.headTeacherName}-${student.className}`;
        if (!teacherMap.has(key)) {
          teacherMap.set(key, {
            name: student.headTeacherName,
            phone: student.headTeacherPhone || '未提供',
            className: student.className || '未分配班级',
            studentCount: 0,
          });
        }
        teacherMap.get(key)!.studentCount++;
      }
    });

    // 8. 为每个班主任补充今日统计数据
    const teachers = Array.from(teacherMap.values()).map(teacher => {
      // 获取该班级的所有学生ID
      const classStudentIds = allStudents
        .filter(s => s.className === teacher.className)
        .map(s => s.id);

      // 查询该班级今日记录
      const classRecords = allRecords.filter(r =>
        classStudentIds.includes(r.studentId)
      );

      // 统计异常数
      const todayAbnormalForClass = classRecords.filter(r =>
        abnormalStatuses.includes(r.healthStatus)
      ).length;

      // 统计事假数
      const todayLeaveForClass = classRecords.filter(r =>
        r.leaveType === '事假'
      ).length;

      // 计算完成率
      const classCompletionRate = teacher.studentCount > 0
        ? Math.round((classRecords.length / (teacher.studentCount * 3)) * 100)
        : 0;

      return {
        id: `${teacher.name}-${teacher.className}`,
        name: teacher.name,
        classId: teacher.className,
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
          completionRate,
          totalClasses,
          totalTeachers: teachers.length,
        },
        teachers,
      },
    };

    console.log('Overview API - Data loaded successfully');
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
