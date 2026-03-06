import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/session';
import { healthRecordManager, studentManager } from '@/storage/database';

/**
 * 测试批量填充 - 绕过前端直接调用
 * 用于排查批量填充是否是前端问题还是后端问题
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getSession();

    if (!user) {
      return NextResponse.json({
        success: false,
        error: '未登录',
      });
    }

    console.log('[批量填充测试] 用户信息:', {
      id: user.id,
      username: user.username,
      role: user.role,
    });

    if (user.role !== 'doctor') {
      return NextResponse.json({
        success: false,
        error: '权限不足，需要校医权限',
        userRole: user.role,
      });
    }

    const body = await request.json();
    const { date, checkType } = body;

    if (!date || !checkType) {
      return NextResponse.json({
        success: false,
        error: '缺少必要参数: date, checkType',
      });
    }

    // 获取所有学生
    const students = await studentManager.getStudents({ limit: 1000000 });

    console.log(`[批量填充测试] 找到 ${students.length} 个学生`);

    let successCount = 0;
    let skipCount = 0;
    const errors: any[] = [];

    for (const student of students) {
      try {
        // 检查是否已存在记录
        const existingRecords = await healthRecordManager.getHealthRecords({
          filters: {
            studentId: student.id,
            date,
            checkType,
          },
          limit: 1,
        });

        if (existingRecords.length > 0) {
          skipCount++;
          continue;
        }

        // 创建新记录
        await healthRecordManager.createHealthRecord({
          studentId: student.id,
          date,
          checkType,
          healthStatus: 'normal',
          isAutoFill: false, // 手动批量填充
        });

        successCount++;
      } catch (error) {
        console.error(`[批量填充测试] 学生 ${student.name} 失败:`, error);
        errors.push({
          studentId: student.id,
          studentName: student.name,
          error: (error as Error).message,
        });
      }
    }

    return NextResponse.json({
      success: true,
      message: '批量填充完成',
      data: {
        totalStudents: students.length,
        successCount,
        skipCount,
        errorCount: errors.length,
        errors: errors.slice(0, 5), // 只返回前5个错误
      },
    });
  } catch (error) {
    console.error('[批量填充测试] 失败:', error);
    return NextResponse.json(
      {
        success: false,
        error: '批量填充失败: ' + (error as Error).message,
      },
      { status: 500 }
    );
  }
}
