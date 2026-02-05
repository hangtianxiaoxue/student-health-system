import { NextRequest, NextResponse } from 'next/server';
import { healthRecordManager, studentManager } from '@/storage/database';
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

    const body = await request.json();
    const { classId, date, checkType } = body;

    if (!date || !checkType) {
      return NextResponse.json(
        { success: false, error: '缺少必要参数' },
        { status: 400 }
      );
    }

    // 获取学生列表
    let students;
    if (classId && classId !== 'all') {
      students = await studentManager.getStudentsByClass(classId);
    } else {
      students = await studentManager.getStudents({ limit: 100000 });
    }

    if (students.length === 0) {
      return NextResponse.json(
        { success: false, error: '没有找到学生' },
        { status: 400 }
      );
    }

    const targetDate = new Date(date);
    let successCount = 0;
    let updatedCount = 0;
    let errors: string[] = [];

    // 遍历所有学生，为每个学生创建或更新健康记录
    for (const student of students) {
      try {
        // 检查是否已存在记录
        const existingRecords = await healthRecordManager.getHealthRecords({
          filters: {
            studentId: student.id,
            checkType,
          },
        });

        const existingRecord = existingRecords.find(r => {
          const recordDate = new Date(r.date).toISOString().split('T')[0];
          const targetDateStr = targetDate.toISOString().split('T')[0];
          return recordDate === targetDateStr;
        });

        if (existingRecord) {
          // 更新现有记录为正常
          await healthRecordManager.updateHealthRecord(existingRecord.id, {
            healthStatus: 'normal',
            disposition: '正常',
            checkedBy: user.id,
          });
          updatedCount++;
        } else {
          // 创建新记录
          await healthRecordManager.createHealthRecord({
            studentId: student.id,
            date: targetDate,
            checkType,
            healthStatus: 'normal',
            disposition: '正常',
            checkedBy: user.id,
          });
          successCount++;
        }
      } catch (error) {
        errors.push(`学生 ${student.name} 处理失败: ${(error as Error).message}`);
      }
    }

    return NextResponse.json({
      success: true,
      message: `处理完成，成功 ${successCount} 条，更新 ${updatedCount} 条`,
      successCount,
      updatedCount,
      total: students.length,
      errors: errors.length > 0 ? errors : undefined,
    });
  } catch (error) {
    console.error('Bulk fill health records error:', error);
    return NextResponse.json(
      { success: false, error: '批量填充失败：' + (error as Error).message },
      { status: 500 }
    );
  }
}
