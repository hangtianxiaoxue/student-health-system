import { NextRequest, NextResponse } from 'next/server';
import { healthRecordManager, studentManager } from '@/storage/database';
import { getSession } from '@/lib/session';
import { format } from 'date-fns';

/**
 * 快速创建测试记录
 * 用于测试和调试
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getSession();
    
    if (!user || user.role !== 'doctor') {
      return NextResponse.json(
        { success: false, error: '权限不足，只有校医可以使用' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { date } = body;

    if (!date) {
      return NextResponse.json(
        { success: false, error: '缺少日期参数' },
        { status: 400 }
      );
    }

    // 获取所有学生
    const students = await studentManager.getStudents({ limit: 10000 });

    if (students.length === 0) {
      return NextResponse.json(
        { success: false, error: '没有学生数据' },
        { status: 400 }
      );
    }

    let successCount = 0;
    let updatedCount = 0;
    const targetDateStr = date;

    // 为每个学生创建晨检、午检、晚检记录
    for (const student of students) {
      for (const checkType of ['morning', 'noon', 'evening'] as const) {
        try {
          // 检查是否已存在记录
          const existingRecords = await healthRecordManager.getHealthRecords({
            filters: {
              studentId: student.id,
              checkType,
            },
            limit: 10000,
          });

          const existingRecord = existingRecords.find(r => {
            const recordDateStr = format(new Date(r.date), 'yyyy-MM-dd');
            return recordDateStr === targetDateStr;
          });

          if (existingRecord) {
            // 更新记录
            await healthRecordManager.updateHealthRecord(existingRecord.id, {
              healthStatus: 'normal',
              disposition: '正常',
              checkedBy: user.id,
              isAutoFill: true,
            });
            updatedCount++;
          } else {
            // 创建新记录
            const newDate = new Date(targetDateStr + 'T00:00:00');
            await healthRecordManager.createHealthRecord({
              studentId: student.id,
              date: newDate,
              checkType,
              healthStatus: 'normal',
              disposition: '正常',
              checkedBy: user.id,
              isAutoFill: true,
            });
            successCount++;
          }
        } catch (error) {
          console.error(`创建记录失败: ${student.name}, ${checkType}`, error);
        }
      }
    }

    return NextResponse.json({
      success: true,
      message: `测试记录创建完成：创建 ${successCount} 条，更新 ${updatedCount} 条`,
      successCount,
      updatedCount,
      totalStudents: students.length,
      totalRecords: students.length * 3, // 每个学生3条记录（晨检、午检、晚检）
    });
  } catch (error) {
    console.error('Create test records error:', error);
    return NextResponse.json(
      { success: false, error: '创建测试记录失败：' + (error as Error).message },
      { status: 500 }
    );
  }
}
