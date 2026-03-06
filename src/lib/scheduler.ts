/**
 * 定时任务管理器
 * 负责管理自动填充规则的定时执行
 */

import * as cron from 'node-cron';
import { autoFillRuleManager, healthRecordManager, studentManager, userManager } from '@/storage/database';

// 定时任务实例
let morningTask: cron.ScheduledTask | null = null;
let noonTask: cron.ScheduledTask | null = null;
let eveningTask: cron.ScheduledTask | null = null;

// 是否已初始化
let initialized = false;

// 初始化锁，防止重复初始化
let initializing = false;

/**
 * 执行自动填充逻辑
 */
async function executeAutoFill(checkType: 'morning' | 'noon' | 'evening') {
  try {
    console.log(`[${new Date().toISOString()}] 开始执行 ${checkType} 自动填充...`);

    // 获取所有启用的自动填充规则
    const rules = await autoFillRuleManager.getAutoFillRules();
    const activeRules = rules.filter(r => r.status === 'active');

    if (activeRules.length === 0) {
      console.log(`[${new Date().toISOString()}] 没有找到启用的自动填充规则`);
      return;
    }

    // 获取校医账号作为执行者
    const doctorUsers = await userManager.getUsersByRole('doctor');
    const doctorUser = doctorUsers.length > 0 ? doctorUsers[0] : null;
    if (!doctorUser) {
      console.log(`[${new Date().toISOString()}] 没有找到校医账号，无法执行自动填充`);
      return;
    }

    // 获取今天的日期
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];
    const currentHour = today.getHours();
    const currentMinute = today.getMinutes();

    console.log(`[${new Date().toISOString()}] ${checkType} 自动填充 - 当前时间: ${currentHour}:${currentMinute}, 日期: ${todayStr}`);
    console.log(`[${new Date().toISOString()}] ${checkType} 自动填充 - 启用规则数量: ${activeRules.length}`);

    let totalProcessed = 0;
    let totalSuccess = 0;
    let totalSkipped = 0;

    // 遍历所有启用的规则
    for (const rule of activeRules) {
      // 检查年份是否匹配
      if (rule.year !== today.getFullYear()) {
        console.log(`[${new Date().toISOString()}] 规则 "${rule.name}" 年份不匹配: 规则年份=${rule.year}, 当前年份=${today.getFullYear()}`);
        continue;
      }

      // 检查今天是否在规则定义的日期范围内
      const ruleDates = (rule.dates as string[]).map(d => {
        const date = new Date(d);
        return date.toISOString().split('T')[0];
      });

      if (!ruleDates.includes(todayStr)) {
        console.log(`[${new Date().toISOString()}] 规则 "${rule.name}" 日期不匹配: 今天=${todayStr}, 规则日期=[${ruleDates.slice(0, 5).join(', ')}...]`);
        continue;
      }

      console.log(`[${new Date().toISOString()}] 规则 "${rule.name}" 匹配成功，开始执行...`);

      // 获取规则指定的时间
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
      }

      // 获取班级ID列表（类型断言）
      const classIds = rule.classIds as string[];

      // 检查当前时间是否在规则时间的容差范围内（±5分钟）
      const [ruleHour, ruleMinute] = ruleTime.split(':').map(Number);
      const ruleTimeInMinutes = ruleHour * 60 + ruleMinute;
      const currentTimeInMinutes = currentHour * 60 + currentMinute;
      const timeDiff = Math.abs(currentTimeInMinutes - ruleTimeInMinutes);

      console.log(`[${new Date().toISOString()}] 规则 "${rule.name}" 时间检查: 规则时间=${ruleTime}, 当前时间=${currentHour}:${currentMinute}, 时间差=${timeDiff}分钟`);

      if (timeDiff > 5) {
        console.log(`[${new Date().toISOString()}] 规则 "${rule.name}" 时间不在容差范围内，跳过`);
        continue;
      }

      // 获取规则指定的班级的所有学生
      const students = [];
      for (const classId of classIds) {
        const classStudents = await studentManager.getStudentsByClass(classId);
        students.push(...classStudents);
      }

      if (students.length === 0) {
        console.log(`[${new Date().toISOString()}] 规则 "${rule.name}" 没有关联的学生，跳过`);
        continue;
      }

      console.log(`[${new Date().toISOString()}] 规则 "${rule.name}" 找到 ${students.length} 个学生，开始填充...`);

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
            return recordDate === todayStr;
          });

          if (existingRecord) {
            // 只覆盖自动填充的记录
            if (existingRecord.isAutoFill) {
              await healthRecordManager.updateHealthRecord(existingRecord.id, {
                healthStatus: 'normal',
                disposition: '正常',
                symptoms: '',
                checkedBy: doctorUser.id,
                isAutoFill: true,  // 保持自动填充标记
              });
              ruleUpdated++;
            } else {
              ruleSkipped++;
            }
          } else {
            // 创建新记录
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
            ruleSuccess++;
          }
        } catch (error) {
          console.error(`处理学生 ${student.id} 失败:`, error);
        }
      }

      totalProcessed += students.length;
      totalSuccess += ruleSuccess + ruleUpdated;
      totalSkipped += ruleSkipped;
      console.log(`[${new Date().toISOString()}] 规则 "${rule.name}" 执行成功: 成功 ${ruleSuccess + ruleUpdated} 条, 跳过 ${ruleSkipped} 条`);
    }

    console.log(`[${new Date().toISOString()}] ${checkType} 自动填充完成: 总处理 ${totalProcessed} 条, 成功 ${totalSuccess} 条, 跳过 ${totalSkipped} 条`);
  } catch (error) {
    console.error(`[${new Date().toISOString()}] ${checkType} 自动填充执行错误:`, error);
  }
}

/**
 * 初始化定时任务
 */
export async function initializeScheduler() {
  console.log('[Scheduler] initializeScheduler called, initialized:', initialized);

  if (initialized) {
    console.log('[Scheduler] 定时任务已初始化，跳过');
    return;
  }

  if (initializing) {
    console.log('[Scheduler] 定时任务正在初始化中，跳过');
    return;
  }

  initializing = true;
  console.log('[Scheduler] 开始初始化定时任务管理器...');

  try {
    // 晨检任务 - 每分钟检查一次是否需要执行
    morningTask = cron.schedule('* * * * *', async () => {
      await executeAutoFill('morning');
    });
    console.log('[Scheduler] 晨检任务已启动');

    // 午检任务 - 每分钟检查一次是否需要执行
    noonTask = cron.schedule('* * * * *', async () => {
      await executeAutoFill('noon');
    });
    console.log('[Scheduler] 午检任务已启动');

    // 晚检任务 - 每分钟检查一次是否需要执行
    eveningTask = cron.schedule('* * * * *', async () => {
      await executeAutoFill('evening');
    });
    console.log('[Scheduler] 晚检任务已启动');

    initialized = true;
    console.log('[Scheduler] ✓ 定时任务管理器初始化完成');
  } catch (error) {
    console.error('[Scheduler] ✗ 定时任务初始化失败:', error);
    throw error;
  } finally {
    initializing = false;
  }
}

/**
 * 停止所有定时任务
 */
export function stopScheduler() {
  if (morningTask) {
    morningTask.stop();
    morningTask = null;
  }
  if (noonTask) {
    noonTask.stop();
    noonTask = null;
  }
  if (eveningTask) {
    eveningTask.stop();
    eveningTask = null;
  }
  initialized = false;
  console.log('定时任务管理器已停止');
}

/**
 * 获取定时任务状态
 */
export function getSchedulerStatus() {
  return {
    initialized,
    morningTaskRunning: morningTask !== null,
    noonTaskRunning: noonTask !== null,
    eveningTaskRunning: eveningTask !== null,
  };
}
