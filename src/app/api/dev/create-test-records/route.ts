import { NextRequest, NextResponse } from 'next/server';
import { studentManager, healthRecordManager } from '@/storage/database';
import { format } from 'date-fns';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { count = 10 } = body;

    // 获取所有学生
    const allStudents = await studentManager.getStudents({ limit: 10000 });

    if (allStudents.length === 0) {
      return NextResponse.json({
        success: false,
        error: '没有学生数据，请先创建学生',
      });
    }

    const today = format(new Date(), 'yyyy-MM-dd');
    const checkTypes: ('morning' | 'noon' | 'evening')[] = ['morning', 'noon', 'evening'];
    const statuses: ('normal' | 'abnormal' | 'leave')[] = ['normal', 'normal', 'normal', 'abnormal', 'leave'];

    const createdRecords = [];

    // 为指定数量的学生创建今日的健康记录
    const studentsToCreate = allStudents.slice(0, count);

    for (const student of studentsToCreate) {
      for (const checkType of checkTypes) {
        const healthStatus = statuses[Math.floor(Math.random() * statuses.length)];

        const record = await healthRecordManager.createHealthRecord({
          studentId: student.id,
          date: new Date(today),
          checkType,
          healthStatus,
          symptoms: healthStatus === 'abnormal' ? '测试症状' : undefined,
          disposition: healthStatus === 'abnormal' ? '建议就医' : healthStatus === 'normal' ? '正常' : '请家长确认',
          checkedBy: 'system',
        });

        createdRecords.push(record);
      }
    }

    return NextResponse.json({
      success: true,
      message: `为 ${studentsToCreate.length} 个学生创建了 ${createdRecords.length} 条今日健康记录`,
      data: {
        students: studentsToCreate.length,
        records: createdRecords.length,
      },
    });
  } catch (error) {
    console.error('Create test records error:', error);
    return NextResponse.json(
      { success: false, error: '创建测试记录失败：' + (error as Error).message },
      { status: 500 }
    );
  }
}
