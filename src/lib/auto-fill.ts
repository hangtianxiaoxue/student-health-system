/**
 * 自动填充工具
 * 在用户登录时自动填充当天的晨检、午检、晚检记录为正常
 */

import { healthRecordManager, studentManager, userManager } from '@/storage/database';

/**
 * 自动填充今天的晨检、午检、晚检记录
 * 
 * 功能说明：
 * - 任何用户登录系统时自动触发
 * - 为所有学生填充当天的晨检、午检、晚检记录为"正常"
 * - 只填充不存在的记录，已存在的记录不受影响
 * - 保留班主任手动填写的记录（通过isAutoFill标记区分）
 * 
 * @returns 填充结果统计
 */
export async function autoFillTodayRecords(): Promise<{
  success: number;
  updated: number;
  skipped: number;
  details: {
    morning: { success: number; updated: number; skipped: number };
    noon: { success: number; updated: number; skipped: number };
    evening: { success: number; updated: number; skipped: number };
  };
}> {
  console.log('[AutoFill] 开始自动填充今天的检测记录...');

  // 获取今天的日期
  const today = new Date();
  const todayStr = today.toISOString().split('T')[0];
  
  // 获取校医账号作为执行者（使用第一个校医账号）
  const doctorUsers = await userManager.getUsersByRole('doctor');
  const doctorUser = doctorUsers.length > 0 ? doctorUsers[0] : null;
  
  if (!doctorUser) {
    console.warn('[AutoFill] 没有找到校医账号，跳过自动填充');
    return {
      success: 0,
      updated: 0,
      skipped: 0,
      details: {
        morning: { success: 0, updated: 0, skipped: 0 },
        noon: { success: 0, updated: 0, skipped: 0 },
        evening: { success: 0, updated: 0, skipped: 0 },
      },
    };
  }

  // 获取所有学生
  const allStudents = await studentManager.getStudents();
  
  if (!allStudents || allStudents.length === 0) {
    console.log('[AutoFill] 没有找到学生，跳过自动填充');
    return {
      success: 0,
      updated: 0,
      skipped: 0,
      details: {
        morning: { success: 0, updated: 0, skipped: 0 },
        noon: { success: 0, updated: 0, skipped: 0 },
        evening: { success: 0, updated: 0, skipped: 0 },
      },
    };
  }

  console.log(`[AutoFill] 找到 ${allStudents.length} 个学生，开始填充...`);

  // 检测类型列表
  const checkTypes: Array<'morning' | 'noon' | 'evening'> = ['morning', 'noon', 'evening'];

  // 统计结果
  const result = {
    success: 0,
    updated: 0,
    skipped: 0,
    details: {
      morning: { success: 0, updated: 0, skipped: 0 },
      noon: { success: 0, updated: 0, skipped: 0 },
      evening: { success: 0, updated: 0, skipped: 0 },
    },
  };

  // 为每个检测类型填充记录
  for (const checkType of checkTypes) {
    console.log(`[AutoFill] 开始填充 ${checkType} 记录...`);

    for (const student of allStudents) {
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
          return recordDate === todayStr;
        });

        if (existingRecord) {
          // 如果记录存在，检查是否是自动填充的记录
          if (existingRecord.isAutoFill) {
            // 更新自动填充的记录为正常
            await healthRecordManager.updateHealthRecord(existingRecord.id, {
              healthStatus: 'normal',
              disposition: '正常',
              symptoms: '',
              checkedBy: doctorUser.id,
              isAutoFill: true,
            });
            result.updated++;
            result.details[checkType].updated++;
          } else {
            // 跳过手动填写的记录
            result.skipped++;
            result.details[checkType].skipped++;
          }
        } else {
          // 创建新的自动填充记录
          await healthRecordManager.createHealthRecord({
            studentId: student.id,
            date: new Date(todayStr),
            checkType,
            healthStatus: 'normal',
            disposition: '正常',
            symptoms: '',
            checkedBy: doctorUser.id,
            isAutoFill: true,
          });
          result.success++;
          result.details[checkType].success++;
        }
      } catch (error) {
        console.error(`[AutoFill] 处理学生 ${student.id} (${student.name}) 的 ${checkType} 记录失败:`, error);
      }
    }

    console.log(`[AutoFill] ${checkType} 填充完成: 成功 ${result.details[checkType].success} 条, 更新 ${result.details[checkType].updated} 条, 跳过 ${result.details[checkType].skipped} 条`);
  }

  const totalProcessed = result.success + result.updated + result.skipped;
  console.log(`[AutoFill] 自动填充完成: 总处理 ${totalProcessed} 条, 成功 ${result.success} 条, 更新 ${result.updated} 条, 跳过 ${result.skipped} 条`);

  return result;
}
