import { NextRequest, NextResponse } from 'next/server';
import { autoFillRuleManager, healthRecordManager, studentManager, userManager } from '@/storage/database';
import { getSession } from '@/lib/session';
import type { AutoFillRule } from '@/storage/database/shared/schema';

/**
 * 手动触发自动填充（调试和测试用）
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getSession();
    
    if (!user || user.role !== 'doctor') {
      return NextResponse.json(
        { success: false, error: '权限不足' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { 
      date, 
      checkType = 'morning', 
      ruleId, 
      classId,
      forceOverwrite = false 
    } = body;

    // 验证参数
    if (!date) {
      return NextResponse.json(
        { success: false, error: '缺少必要参数: date' },
        { status: 400 }
      );
    }

    const targetDate = new Date(date);
    const targetDateStr = targetDate.toISOString().split('T')[0];
    const targetYear = targetDate.getFullYear();

    console.log(`[手动触发] 开始执行 ${checkType} 自动填充，日期: ${targetDateStr}`);

    // 获取校医账号作为执行者
    const doctorUsers = await userManager.getUsersByRole('doctor');
    const doctorUser = doctorUsers.length > 0 ? doctorUsers[0] : null;
    if (!doctorUser) {
      return NextResponse.json(
        { success: false, error: '没有找到校医账号，无法执行自动填充' },
        { status: 400 }
      );
    }

    let rules: AutoFillRule[] = [];
    
    // 如果指定了规则ID，只使用该规则
    if (ruleId) {
      const rule = await autoFillRuleManager.getAutoFillRuleById(ruleId);
      if (rule) {
        rules = [rule];
      }
    } else if (classId) {
      // 如果指定了班级ID，查找包含该班级的规则
      const allRules = await autoFillRuleManager.getAutoFillRules();
      rules = allRules.filter(r => 
        r.status === 'active' && 
        (r.classIds as string[]).includes(classId) &&
        r.year === targetYear
      );
    } else {
      // 使用所有启用的规则
      rules = await autoFillRuleManager.getActiveRules();
      rules = rules.filter(r => r.year === targetYear);
    }

    if (rules.length === 0) {
      return NextResponse.json(
        { success: false, error: '没有找到符合条件的自动填充规则' },
        { status: 400 }
      );
    }

    console.log(`[手动触发] 找到 ${rules.length} 个规则`);

    let totalProcessed = 0;
    let totalSuccess = 0;
    let totalUpdated = 0;
    let totalSkipped = 0;
    const results = [];

    // 遍历所有规则
    for (const rule of rules) {
      console.log(`[手动触发] 处理规则: ${rule.name}`);

      // 获取规则指定的时间（用于验证）
      let ruleTime: string;
      switch (checkType) {
        case 'morning':
          ruleTime = rule.morningTime || '08:00';
          break;
        case 'noon':
          ruleTime = rule.noonTime || '12:00';
          break;
        case 'evening':
          ruleTime = rule.eveningTime || '16:30';
          break;
        default:
          console.log(`[手动触发] 不支持的检测类型: ${checkType}`);
          continue;
      }

      // 检查日期是否匹配
      const ruleDates = (rule.dates as string[]).map(d => {
        const date = new Date(d);
        return date.toISOString().split('T')[0];
      });

      if (!ruleDates.includes(targetDateStr)) {
        console.log(`[手动触发] 规则 "${rule.name}" 日期不匹配，跳过`);
        console.log(`[手动触发] 规则日期范围: ${ruleDates.slice(0, 5).join(', ')}...${ruleDates.length > 5 ? ` (共${ruleDates.length}天)` : ''}`);
        console.log(`[手动触发] 目标日期: ${targetDateStr}`);

        // 添加到结果中，便于前端显示
        results.push({
          ruleId: rule.id,
          ruleName: rule.name,
          success: 0,
          updated: 0,
          skipped: 0,
          total: 0,
          error: '日期不匹配',
          ruleDates: ruleDates.slice(0, 10), // 显示前10个日期
          targetDate: targetDateStr,
        });
        continue;
      }

      console.log(`[手动触发] 规则时间: ${ruleTime}`);
      console.log(`[手动触发] 规则日期包含目标日期: ✓`);

      // 获取班级ID列表
      const classIds = rule.classIds as string[];
      console.log(`[手动触发] 规则关联班级数: ${classIds.length}`);
      const students = [];

      // 获取规则指定的班级的所有学生
      for (const cId of classIds) {
        const classStudents = await studentManager.getStudentsByClass(cId);
        students.push(...classStudents);
      }

      if (students.length === 0) {
        console.log(`[手动触发] 规则 "${rule.name}" 没有关联的学生，跳过`);
        continue;
      }

      console.log(`[手动触发] 规则 "${rule.name}" 找到 ${students.length} 个学生`);

      // 处理每个学生的记录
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
            if (forceOverwrite || existingRecord.isAutoFill) {
              // 强制覆盖或只覆盖自动填充的记录
              await healthRecordManager.updateHealthRecord(existingRecord.id, {
                healthStatus: 'normal',
                disposition: '正常',
                symptoms: '',
                checkedBy: doctorUser.id,
                isAutoFill: true,  // 保持自动填充标记
              });
              if (existingRecord.isAutoFill) {
                ruleUpdated++;
              } else {
                ruleUpdated++;  // 强制覆盖手动记录
              }
            } else {
              // 跳过手动填写的记录
              ruleSkipped++;
              console.log(`[手动触发] 跳过手动填写的记录: 学生 ${student.name}`);
            }
          } else {
            // 创建新记录
            await healthRecordManager.createHealthRecord({
              studentId: student.id,
              date: targetDate,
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
          console.error(`[手动触发] 处理学生 ${student.id} 失败:`, error);
        }
      }

      totalProcessed += students.length;
      totalSuccess += ruleSuccess;
      totalUpdated += ruleUpdated;
      totalSkipped += ruleSkipped;

      results.push({
        ruleId: rule.id,
        ruleName: rule.name,
        success: ruleSuccess,
        updated: ruleUpdated,
        skipped: ruleSkipped,
        total: students.length,
      });

      console.log(`[手动触发] 规则 "${rule.name}" 完成: 成功 ${ruleSuccess}, 更新 ${ruleUpdated}, 跳过 ${ruleSkipped}`);
    }

    console.log(`[手动触发] 总计: 处理 ${totalProcessed}, 成功 ${totalSuccess}, 更新 ${totalUpdated}, 跳过 ${totalSkipped}`);

    return NextResponse.json({
      success: true,
      message: `手动填充完成：处理 ${totalProcessed} 条，成功 ${totalSuccess} 条，更新 ${totalUpdated} 条，跳过 ${totalSkipped} 条`,
      date: targetDateStr,
      checkType,
      totalProcessed,
      totalSuccess,
      totalUpdated,
      totalSkipped,
      results,
    });
  } catch (error) {
    console.error('[手动触发] 错误:', error);
    return NextResponse.json(
      { success: false, error: '手动填充失败：' + (error as Error).message },
      { status: 500 }
    );
  }
}
