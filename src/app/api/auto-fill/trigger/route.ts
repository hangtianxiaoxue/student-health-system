import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/session';
import { autoFillRuleManager, studentManager, healthRecordManager, userManager } from '@/storage/database';

/**
 * 手动触发自动填充
 * 用于测试和手动执行
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getSession();

    if (!user || user.role !== 'doctor') {
      return NextResponse.json(
        { success: false, error: '权限不足，只有校医可以触发自动填充' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { checkType, ruleId, date } = body;

    if (!checkType || !['morning', 'noon', 'evening'].includes(checkType)) {
      return NextResponse.json(
        { success: false, error: '请指定检查类型 (morning/noon/evening)' },
        { status: 400 }
      );
    }

    // 获取要执行的规则
    const rules = await autoFillRuleManager.getAutoFillRules();
    let targetRules;

    if (ruleId) {
      // 执行指定的规则
      targetRules = rules.filter(r => r.id === ruleId && r.status === 'active');
    } else {
      // 执行所有启用的规则
      targetRules = rules.filter(r => r.status === 'active');
    }

    if (targetRules.length === 0) {
      return NextResponse.json(
        { success: false, error: '没有找到可执行的自动填充规则' },
        { status: 400 }
      );
    }

    // 获取目标日期（默认为今天）
    const targetDate = date ? new Date(date) : new Date();
    const targetDateStr = targetDate.toISOString().split('T')[0];

    let totalRecords = 0;
    let results = [];

    // 获取校医账号作为执行者
    const doctorUsers = await userManager.getUsersByRole('doctor');
    const doctorUser = doctorUsers.length > 0 ? doctorUsers[0] : null;

    if (!doctorUser) {
      return NextResponse.json(
        { success: false, error: '没有找到校医账号，无法执行自动填充' },
        { status: 400 }
      );
    }

    for (const rule of targetRules) {
      // 检查年份是否匹配
      if (rule.year !== targetDate.getFullYear()) {
        continue;
      }

      // 检查日期是否在规则定义的范围内
      const ruleDates = (rule.dates as string[]).map(d => {
        const d2 = new Date(d);
        return d2.toISOString().split('T')[0];
      });

      if (!ruleDates.includes(targetDateStr)) {
        continue;
      }

      // 获取规则指定的班级的所有学生
      const students = [];
      const classIds = rule.classIds as string[];
      const classDetails = [];

      for (const classId of classIds) {
        const classStudents = await studentManager.getStudentsByClass(classId);
        students.push(...classStudents);
        classDetails.push({
          classId,
          studentCount: classStudents.length,
        });
      }

      if (students.length === 0) {
        results.push({
          ruleId: rule.id,
          ruleName: rule.name,
          studentCount: 0,
          message: '该规则没有关联的学生',
          classIds,
          classDetails,
          hint: `请检查以下班级是否有学生: ${classDetails.map(d => d.classId).join(', ')}`,
        });
        continue;
      }

      // 直接调用healthRecordManager进行填充
      let ruleSuccess = 0;
      let ruleUpdated = 0;
      let ruleSkipped = 0;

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
            return recordDate === targetDateStr;
          });

          if (existingRecord) {
            // 只覆盖自动填充的记录
            if (existingRecord.isAutoFill) {
              await healthRecordManager.updateHealthRecord(existingRecord.id, {
                healthStatus: 'normal',
                disposition: '正常',
                symptoms: '',
                checkedBy: doctorUser.id,
              });
              ruleUpdated++;
            } else {
              ruleSkipped++;
            }
          } else {
            // 创建新记录
            await healthRecordManager.createHealthRecord({
              studentId: student.id,
              date: new Date(targetDateStr),
              checkType,
              healthStatus: 'normal',
              disposition: '正常',
              symptoms: '',
              checkedBy: doctorUser.id,
              isAutoFill: true,
            });
            ruleSuccess++;
          }
        } catch (error) {
          console.error(`处理学生 ${student.id} 失败:`, error);
        }
      }

      totalRecords += students.length;
      results.push({
        ruleId: rule.id,
        ruleName: rule.name,
        studentCount: students.length,
        successCount: ruleSuccess,
        updatedCount: ruleUpdated,
        skippedCount: ruleSkipped,
        message: `成功 ${ruleSuccess + ruleUpdated} 条, 跳过 ${ruleSkipped} 条`,
      });
    }

    return NextResponse.json({
      success: true,
      message: `触发完成，共处理 ${totalRecords} 条记录`,
      totalRecords,
      results,
    });
  } catch (error) {
    console.error('Trigger auto fill error:', error);
    return NextResponse.json(
      { success: false, error: '触发自动填充失败：' + (error as Error).message },
      { status: 500 }
    );
  }
}
