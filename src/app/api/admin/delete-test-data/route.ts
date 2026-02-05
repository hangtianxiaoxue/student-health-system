import { NextRequest, NextResponse } from 'next/server';
import { studentManager, healthRecordManager } from '@/storage/database';
import { getSession } from '@/lib/session';

export async function POST(request: NextRequest) {
  try {
    const user = await getSession(request);
    
    if (!user || user.role !== 'doctor') {
      return NextResponse.json(
        { success: false, error: '权限不足，只有校医可以删除测试数据' },
        { status: 403 }
      );
    }

    const { confirm } = await request.json();

    if (!confirm || confirm !== 'DELETE_ALL_DATA') {
      return NextResponse.json(
        { success: false, error: '请确认删除操作' },
        { status: 400 }
      );
    }

    // 先删除所有健康记录
    const deletedRecordsCount = await healthRecordManager.deleteAllHealthRecords();

    // 删除所有学生
    const deletedStudentsCount = await studentManager.deleteAllStudents();

    return NextResponse.json({
      success: true,
      message: '删除成功',
      deletedStudentsCount,
      deletedRecordsCount,
    });
  } catch (error) {
    console.error('Delete test data error:', error);
    return NextResponse.json(
      { success: false, error: '删除失败：' + (error as Error).message },
      { status: 500 }
    );
  }
}
