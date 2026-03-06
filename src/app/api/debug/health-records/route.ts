import { NextRequest, NextResponse } from 'next/server';
import { healthRecordManager, studentManager } from '@/storage/database';
import { format } from 'date-fns';
import { getSession } from '@/lib/session';

/**
 * 调试接口：查看健康记录
 * 用于排查记录显示问题
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getSession();
    
    if (!user) {
      return NextResponse.json(
        { success: false, error: '未登录' },
        { status: 401 }
      );
    }

    const searchParams = request.nextUrl.searchParams;
    const date = searchParams.get('date');

    // 获取所有健康记录
    const allRecords = await healthRecordManager.getHealthRecords({ limit: 1000000 });

    // 按日期过滤
    let filteredRecords = allRecords;
    if (date) {
      filteredRecords = allRecords.filter(r => {
        const recordDateStr = format(new Date(r.date), 'yyyy-MM-dd');
        return recordDateStr === date;
      });
    }

    // 获取学生信息
    const students = await studentManager.getStudents({ limit: 1000000 });
    const studentMap = new Map(students.map(s => [s.id, s]));

    // 组合数据
    const recordsWithDetails = filteredRecords.map(record => {
      const student = studentMap.get(record.studentId);
      return {
        ...record,
        studentName: student?.name || '未知',
        className: student?.classId || '未知',
        recordDateStr: format(new Date(record.date), 'yyyy-MM-dd'),
        recordDateISO: new Date(record.date).toISOString(),
      };
    });

    // 按学生分组
    const recordsByStudent = new Map<string, typeof recordsWithDetails>();
    recordsWithDetails.forEach(record => {
      if (!recordsByStudent.has(record.studentId)) {
        recordsByStudent.set(record.studentId, []);
      }
      recordsByStudent.get(record.studentId)!.push(record);
    });

    // 统计信息
    const stats = {
      totalRecords: allRecords.length,
      filteredRecords: filteredRecords.length,
      studentsWithRecords: recordsByStudent.size,
      recordsByCheckType: {
        morning: filteredRecords.filter(r => r.checkType === 'morning').length,
        noon: filteredRecords.filter(r => r.checkType === 'noon').length,
        evening: filteredRecords.filter(r => r.checkType === 'evening').length,
      },
      recordsByStatus: {
        normal: filteredRecords.filter(r => r.healthStatus === 'normal').length,
        abnormal: filteredRecords.filter(r => r.healthStatus === 'abnormal').length,
        leave: filteredRecords.filter(r => r.healthStatus === 'leave').length,
      },
      recordsByAutoFill: {
        auto: filteredRecords.filter(r => r.isAutoFill === true).length,
        manual: filteredRecords.filter(r => r.isAutoFill === false).length,
      },
    };

    return NextResponse.json({
      success: true,
      stats,
      records: recordsWithDetails,
      recordsByStudent: Array.from(recordsByStudent.entries()).map(([studentId, records]) => ({
        studentId,
        studentName: records[0]?.studentName || '未知',
        records,
      })),
    });
  } catch (error) {
    console.error('Debug health records error:', error);
    return NextResponse.json(
      { success: false, error: '调试失败：' + (error as Error).message },
      { status: 500 }
    );
  }
}
