import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/session';
import { studentManager, healthRecordManager, classManager } from '@/storage/database';

/**
 * 获取班级概览数据（班主任专用）
 * 只返回班主任自己班级的数据
 */
export async function GET(request: NextRequest) {
  try {
    // 验证用户session
    const user = await getSession(request);

    if (!user) {
      return NextResponse.json(
        { success: false, error: '请先登录' },
        { status: 401 }
      );
    }

    // 获取班级ID参数
    const searchParams = request.nextUrl.searchParams;
    const classId = searchParams.get('classId');

    if (!classId) {
      return NextResponse.json(
        { success: false, error: '缺少班级ID' },
        { status: 400 }
      );
    }

    // 权限控制：班主任只能查看自己的班级
    if (user.role === 'teacher' && user.classId !== classId) {
      return NextResponse.json(
        { success: false, error: '权限不足，只能查看自己的班级' },
        { status: 403 }
      );
    }

    // 获取班级信息
    const classInfo = await classManager.getClassById(classId);
    if (!classInfo) {
      return NextResponse.json(
        { success: false, error: '班级不存在' },
        { status: 404 }
      );
    }

    // 获取该班级的所有学生
    const students = await studentManager.getStudents({
      filters: { classId },
      limit: 100000,
    });

    const studentCount = students.length;

    // 获取今日日期
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    // 获取今日该班级的健康记录
    const allRecords = await healthRecordManager.getHealthRecords({
      limit: 100000,
      filters: {
        dateRange: { start: today, end: tomorrow }
      }
    });

    // 过滤出该班级的记录
    const classRecords = allRecords.filter(record => {
      return students.some(student => student.id === record.studentId);
    });

    // 统计今日异常数
    const todayAbnormal = classRecords.filter(
      r => r.healthStatus === 'abnormal'
    ).length;

    // 统计今日事假数
    const todayLeave = classRecords.filter(
      r => r.healthStatus === 'leave'
    ).length;

    // 计算完成率（每人每天可能有3条记录：晨检、午检、晚检）
    const totalRecords = classRecords.length;
    const completionRate = studentCount > 0
      ? Math.round((totalRecords / (studentCount * 3)) * 100)
      : 0;

    const response = {
      success: true,
      data: {
        studentCount,
        todayAbnormal,
        todayLeave,
        completionRate,
        className: classInfo.name,
      },
    };

    return NextResponse.json(response);

  } catch (error) {
    console.error('Class overview API - Error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : '获取班级概览失败',
      },
      { status: 500 }
    );
  }
}
