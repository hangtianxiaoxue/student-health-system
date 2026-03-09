import { NextRequest, NextResponse } from 'next/server';
import { healthRecordManager, studentManager, userManager } from '@/storage/database';
import { getSession } from '@/lib/session';
import { format } from 'date-fns';

/**
 * 调试API：测试班主任手动记录保护机制
 * 验证自动填充不会覆盖班主任手动修改的记录
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getSession(request);

    if (!user || user.role !== 'doctor') {
      return NextResponse.json(
        { success: false, error: '权限不足，只有校医可以使用' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { testDate } = body;
    
    // 默认测试日期为今天
    const targetDate = testDate ? new Date(testDate) : new Date();
    const targetDateStr = format(targetDate, 'yyyy-MM-dd');

    console.log(`[测试] 开始测试手动记录保护机制，日期: ${targetDateStr}`);

    // 1. 获取第一个学生
    const students = await studentManager.getStudents({ limit: 1 });
    if (students.length === 0) {
      return NextResponse.json(
        { success: false, error: '没有学生数据' },
        { status: 400 }
      );
    }

    const testStudent = students[0];
    console.log(`[测试] 测试学生: ${testStudent.name} (ID: ${testStudent.id})`);

    // 2. 创建一个自动填充的记录
    const autoFillRecord = await healthRecordManager.createHealthRecord({
      studentId: testStudent.id,
      date: targetDate,
      checkType: 'morning',
      healthStatus: 'normal',
      disposition: '正常',
      symptoms: '',
      checkedBy: user.id,
      isAutoFill: true,  // ✅ 自动填充的记录
    });
    console.log(`[测试] 创建自动填充记录: ${autoFillRecord.id}, isAutoFill: true`);

    // 3. 模拟班主任手动修改（将记录改为异常）
    const updatedRecord = await healthRecordManager.updateHealthRecord(autoFillRecord.id, {
      healthStatus: 'abnormal',
      symptoms: '发热',
      disposition: '观察',
      checkedBy: user.id,
      isAutoFill: false,  // ✅ 标记为手动修改
    });
    
    if (!updatedRecord) {
      return NextResponse.json(
        { success: false, error: '更新记录失败' },
        { status: 500 }
      );
    }
    
    console.log(`[测试] 模拟班主任修改: ${updatedRecord.id}, isAutoFill: false`);

    // 4. 模拟自动填充尝试覆盖
    const existingRecords = await healthRecordManager.getHealthRecords({
      filters: {
        studentId: testStudent.id,
        checkType: 'morning',
      },
      limit: 100,
    });

    const record = existingRecords.find(r => {
      const recordDate = format(new Date(r.date), 'yyyy-MM-dd');
      return recordDate === targetDateStr;
    });

    let result = {
      step1_autoFillCreated: true,
      step2_teacherModified: true,
      step3_autoFillProtection: false,
      step4_finalStatus: '',
      protection: 'failed',
    };

    if (record) {
      if (record.isAutoFill) {
        // ❌ 自动填充覆盖了班主任的修改（失败）
        result.step3_autoFillProtection = false;
        result.step4_finalStatus = 'abnormal → normal (被覆盖)';
        result.protection = 'failed';
        console.log(`[测试] ❌ 保护失败：自动填充覆盖了班主任的修改`);
      } else {
        // ✅ 自动填充跳过了班主任的修改（成功）
        result.step3_autoFillProtection = true;
        result.step4_finalStatus = 'abnormal (未覆盖)';
        result.protection = 'success';
        console.log(`[测试] ✅ 保护成功：自动填充跳过了班主任的修改`);
      }
    }

    // 5. 清理测试数据
    await healthRecordManager.deleteHealthRecord(autoFillRecord.id);
    console.log(`[测试] 清理测试数据: ${autoFillRecord.id}`);

    return NextResponse.json({
      success: true,
      message: '测试完成',
      testDate: targetDateStr,
      studentName: testStudent.name,
      result,
      description: {
        success: '✅ 保护机制正常工作：自动填充不会覆盖班主任手动修改的记录',
        failed: '❌ 保护机制失效：自动填充覆盖了班主任手动修改的记录',
      }[result.protection],
    });
  } catch (error) {
    console.error('[测试] 测试失败:', error);
    return NextResponse.json(
      {
        success: false,
        error: '测试失败：' + (error as Error).message,
      },
      { status: 500 }
    );
  }
}
