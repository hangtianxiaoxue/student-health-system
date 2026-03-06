import { NextRequest, NextResponse } from 'next/server';
import { healthRecordManager, studentManager } from '@/storage/database';
import { getSession } from '@/lib/session';
import { format } from 'date-fns';

/**
 * 调试接口 - 检查指定日期的健康记录
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getSession();
    if (!user) {
      return NextResponse.json({ success: false, error: '未登录' });
    }

    const searchParams = request.nextUrl.searchParams;
    const date = searchParams.get('date');

    if (!date) {
      return NextResponse.json({
        success: false,
        error: '缺少日期参数',
      });
    }

    console.log('[调试] 检查日期:', date);

    // 获取所有健康记录
    const allRecords = await healthRecordManager.getHealthRecords({ limit: 1000000 });
    console.log('[调试] 数据库中总记录数:', allRecords.length);

    // 过滤出指定日期的记录（使用 format 函数）
    const targetRecords = allRecords.filter(r => {
      const recordDateStr = format(new Date(r.date), 'yyyy-MM-dd');
      console.log(`[调试] 记录ID: ${r.id}, 学生ID: ${r.studentId}, 日期字符串: ${recordDateStr}, 检测类型: ${r.checkType}, 健康状态: ${r.healthStatus}`);
      return recordDateStr === date;
    });

    console.log('[调试] 匹配的记录数:', targetRecords.length);

    // 获取学生信息
    const studentMap = new Map();
    const students = await studentManager.getStudents({ limit: 1000000 });
    students.forEach(s => studentMap.set(s.id, s));

    // 补充学生信息
    const recordsWithStudentInfo = targetRecords.map(r => ({
      ...r,
      date: {
        original: r.date,
        formatted: format(new Date(r.date), 'yyyy-MM-dd'),
        iso: new Date(r.date).toISOString(),
      },
      student: studentMap.get(r.studentId),
    }));

    return NextResponse.json({
      success: true,
      data: {
        queryDate: date,
        totalRecords: allRecords.length,
        matchedRecords: targetRecords.length,
        records: recordsWithStudentInfo,
      },
    });
  } catch (error) {
    console.error('[调试] 查询失败:', error);
    return NextResponse.json(
      {
        success: false,
        error: '查询失败: ' + (error as Error).message,
      },
      { status: 500 }
    );
  }
}
