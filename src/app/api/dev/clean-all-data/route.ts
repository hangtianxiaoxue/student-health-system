import { NextRequest, NextResponse } from 'next/server';
import { studentManager, healthRecordManager } from '@/storage/database';

export async function POST(request: NextRequest) {
  try {
    // 警告：这是一个开发模式的接口，生产环境应该删除
    const env = process.env.NODE_ENV || 'development';
    
    if (env !== 'development') {
      return NextResponse.json(
        { success: false, error: '此接口仅在开发环境可用' },
        { status: 403 }
      );
    }

    const { confirm } = await request.json();

    if (!confirm || confirm !== 'DELETE_ALL_DATA') {
      return NextResponse.json(
        { success: false, error: '请确认删除操作，必须发送 {confirm: "DELETE_ALL_DATA"}' },
        { status: 400 }
      );
    }

    console.log('[DEV] 开始删除所有测试数据...');

    // 先删除所有健康记录
    const deletedRecordsCount = await healthRecordManager.deleteAllHealthRecords();
    console.log(`[DEV] 已删除 ${deletedRecordsCount} 条健康记录`);

    // 删除所有学生
    const deletedStudentsCount = await studentManager.deleteAllStudents();
    console.log(`[DEV] 已删除 ${deletedStudentsCount} 名学生`);

    return NextResponse.json({
      success: true,
      message: '所有测试数据已清空',
      deletedStudentsCount,
      deletedRecordsCount,
    });
  } catch (error) {
    console.error('[DEV] Delete test data error:', error);
    return NextResponse.json(
      { success: false, error: '删除失败：' + (error as Error).message },
      { status: 500 }
    );
  }
}
