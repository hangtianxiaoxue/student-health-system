/**
 * 定时任务管理器
 * 负责管理自动填充规则的定时执行
 * 支持补执行历史未执行的任务
 */

import * as cron from 'node-cron';
import { autoFillRuleManager, healthRecordManager, studentManager, userManager } from '@/storage/database';

// 定时任务实例
let morningTask: cron.ScheduledTask | null = null;
let noonTask: cron.ScheduledTask | null = null;
let eveningTask: cron.ScheduledTask | null = null;
let catchUpTask: cron.ScheduledTask | null = null;

// 是否已初始化
let initialized = false;

// 初始化锁，防止重复初始化
let initializing = false;

// 时间容差（分钟）：在规则执行时间的容差范围内才执行
const TIME_TOLERANCE_MINUTES = 30;

/**
 * 检查某天某检测类型是否已经执行过自动填充
 */
async function hasExecutedAutoFill(ruleId: string, dateStr: string, checkType: 'morning' | 'noon' | 'evening'): Promise<boolean> {
  try {
    const history = await autoFillRuleManager.getFillHistory(ruleId, 1000);
    // 检查是否已有该日期的执行记录
    return history.some(h => {
      const historyDate = new Date(h.filledDate).toISOString().split('T')[0];
      return historyDate === dateStr;
    });
  } catch (error) {
    console.error(`检查自动填充历史失败:`, error);
    return false;
  }
}

/**
 * 为特定日期和检测类型执行自动填充
 */
async function executeAutoFillForDate(
  checkType: 'morning' | 'noon' | 'evening',
  targetDate: Date,
  rule: any,
  doctorUser: any,
  classIds: string[]
) {
  const targetDateStr = targetDate.toISOString().split('T')[0];
  console.log(`[${new Date().toISOString()}] 为日期 ${targetDateStr} 执行 ${checkType} 自动填充...`);

  // 检查是否已经执行过
  const hasExecuted = await hasExecutedAutoFill(rule.id, targetDateStr, checkType);
  if (hasExecuted) {
    console.log(`[${new Date().toISOString()}] 规则 "${rule.name}" 日期 ${targetDateStr} ${checkType} 已执行过，跳过`);
    return { success: 0, updated: 0, skipped: 0 };
  }

  // 获取规则指定的班级的所有学生
  const students = [];
  for (const classId of classIds) {
    const classStudents = await studentManager.getStudentsByClass(classId);
    students.push(...classStudents);
  }

  if (students.length === 0) {
    console.log(`[${new Date().toISOString()}] 规则 "${rule.name}" 日期 ${targetDateStr} 没有关联的学生，跳过`);
    return { success: 0, updated: 0, skipped: 0 };
  }

  console.log(`[${new Date().toISOString()}] 规则 "${rule.name}" 日期 ${targetDateStr} 找到 ${students.length} 个学生，开始填充...`);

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

  const totalAffected = ruleSuccess + ruleUpdated;
  
  // 记录执行历史
  if (totalAffected > 0) {
    try {
      await autoFillRuleManager.addFillHistory(
        rule.id,
        new Date(targetDateStr),
        totalAffected
      );
      console.log(`[${new Date().toISOString()}] 规则 "${rule.name}" 日期 ${targetDateStr} 执行成功: 成功 ${ruleSuccess} 条, 更新 ${ruleUpdated} 条, 跳过 ${ruleSkipped} 条`);
    } catch (error) {
      console.error(`记录自动填充历史失败:`, error);
    }
  }

  return { success: ruleSuccess, updated: ruleUpdated, skipped: ruleSkipped };
}

/**
 * 执行自动填充逻辑（实时）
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
    const currentDayOfWeek = today.getDay(); // 0=周日, 1=周一, ..., 6=周六

    console.log(`[${new Date().toISOString()}] ${checkType} 自动填充 - 当前时间: ${currentHour}:${currentMinute}, 日期: ${todayStr}, 星期${currentDayOfWeek}`);
    console.log(`[${new Date().toISOString()}] ${checkType} 自动填充 - 启用规则数量: ${activeRules.length}`);

    // 快速检查：如果现在是工作时间外，跳过
    // 晨检：7:00-9:00, 午检：11:00-13:00, 晚检：15:00-17:00
    let isWorkTime = false;
    switch (checkType) {
      case 'morning':
        isWorkTime = currentHour >= 7 && currentHour <= 9;
        break;
      case 'noon':
        isWorkTime = currentHour >= 11 && currentHour <= 13;
        break;
      case 'evening':
        isWorkTime = currentHour >= 15 && currentHour <= 17;
        break;
    }

    if (!isWorkTime) {
      console.log(`[${new Date().toISOString()}] ${checkType} 不在工作时间范围内，跳过检查`);
      return;
    }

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

      // 快速检查：检查今天是否在规则定义的日期范围内
      const ruleDates = (rule.dates as string[]).map(d => {
        const date = new Date(d);
        return date.toISOString().split('T')[0];
      });

      if (!ruleDates.includes(todayStr)) {
        continue; // 不输出日志，减少日志输出
      }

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
      
      // 如果没有指定班级，跳过
      if (!classIds || classIds.length === 0) {
        continue;
      }

      // 检查当前时间是否在规则时间的容差范围内
      const [ruleHour, ruleMinute] = ruleTime.split(':').map(Number);
      const ruleTimeInMinutes = ruleHour * 60 + ruleMinute;
      const currentTimeInMinutes = currentHour * 60 + currentMinute;
      const timeDiff = Math.abs(currentTimeInMinutes - ruleTimeInMinutes);

      if (timeDiff > TIME_TOLERANCE_MINUTES) {
        continue; // 不在容差范围内，跳过
      }

      console.log(`[${new Date().toISOString()}] 规则 "${rule.name}" 开始执行 ${checkType} 自动填充...`);

      // 执行自动填充
      const result = await executeAutoFillForDate(checkType, today, rule, doctorUser, classIds);
      totalProcessed += result.success + result.updated + result.skipped;
      totalSuccess += result.success + result.updated;
      totalSkipped += result.skipped;
    }

    if (totalProcessed > 0) {
      console.log(`[${new Date().toISOString()}] ${checkType} 自动填充完成: 总处理 ${totalProcessed} 条, 成功 ${totalSuccess} 条, 跳过 ${totalSkipped} 条`);
    }
  } catch (error) {
    console.error(`[${new Date().toISOString()}] ${checkType} 自动填充执行错误:`, error);
  }
}

/**
 * 补执行历史未执行的自动填充任务
 * 每小时执行一次，检查过去7天内是否有未执行的任务
 */
async function catchUpMissedAutoFill() {
  try {
    console.log(`[${new Date().toISOString()}] 开始检查并补执行历史未执行的自动填充任务...`);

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
    const todayYear = today.getFullYear();
    const currentHour = today.getHours();

    // 检查今天及过去7天的数据
    const daysToCheck = 7;
    for (let dayOffset = 0; dayOffset <= daysToCheck; dayOffset++) {
      const checkDate = new Date(today);
      checkDate.setDate(checkDate.getDate() - dayOffset);
      const checkDateStr = checkDate.toISOString().split('T')[0];

      // 对于今天，只检查已经过去的检测时间
      if (dayOffset === 0) {
        const todayCheckTimes = {
          morning: 8,  // 晨检8点
          noon: 12,    // 午检12点
          evening: 16  // 晚检16点
        };

        // 根据当前时间决定检查哪些检测类型
        const checkTypes: Array<'morning' | 'noon' | 'evening'> = [];
        
        if (currentHour > todayCheckTimes.morning + 1) {  // 9点后检查晨检
          checkTypes.push('morning');
        }
        if (currentHour > todayCheckTimes.noon + 1) {  // 13点后检查午检
          checkTypes.push('noon');
        }
        if (currentHour > todayCheckTimes.evening + 1) {  // 17点后检查晚检
          checkTypes.push('evening');
        }

        if (checkTypes.length === 0) {
          console.log(`[${new Date().toISOString()}] 今天 ${checkDateStr} 的检测时间还未到，跳过`);
          continue;
        }

        console.log(`[${new Date().toISOString()}] 检查日期: ${checkDateStr} (今天, 检查类型: ${checkTypes.join(', ')})`);

        // 遍历所有启用的规则
        for (const rule of activeRules) {
          // 检查年份是否匹配
          if (rule.year !== todayYear) {
            continue;
          }

          // 检查该日期是否在规则定义的日期范围内
          const ruleDates = (rule.dates as string[]).map(d => {
            const date = new Date(d);
            return date.toISOString().split('T')[0];
          });

          if (!ruleDates.includes(checkDateStr)) {
            continue;
          }

          // 获取班级ID列表
          const classIds = rule.classIds as string[];

          // 为今天已过的检测类型检查并执行
          for (const checkType of checkTypes) {
            try {
              const result = await executeAutoFillForDate(checkType, checkDate, rule, doctorUser, classIds);
              if (result.success + result.updated > 0) {
                console.log(`[${new Date().toISOString()}] 补执行成功: 规则="${rule.name}", 日期=${checkDateStr}, ${checkType}, 成功=${result.success}, 更新=${result.updated}`);
              }
            } catch (error) {
              console.error(`补执行失败: 规则="${rule.name}", 日期=${checkDateStr}, ${checkType}`, error);
            }
          }
        }

        continue;  // 处理完今天后继续处理过去几天
      }

      // 对于过去几天，检查所有检测类型
      console.log(`[${new Date().toISOString()}] 检查日期: ${checkDateStr} (过去)`);

      // 遍历所有启用的规则
      for (const rule of activeRules) {
        // 检查年份是否匹配
        if (rule.year !== todayYear) {
          continue;
        }

        // 检查该日期是否在规则定义的日期范围内
        const ruleDates = (rule.dates as string[]).map(d => {
          const date = new Date(d);
          return date.toISOString().split('T')[0];
        });

        if (!ruleDates.includes(checkDateStr)) {
          continue;
        }

        // 获取班级ID列表
        const classIds = rule.classIds as string[];

        // 为每个检测类型检查并执行
        for (const checkType of ['morning', 'noon', 'evening'] as const) {
          try {
            const result = await executeAutoFillForDate(checkType, checkDate, rule, doctorUser, classIds);
            if (result.success + result.updated > 0) {
              console.log(`[${new Date().toISOString()}] 补执行成功: 规则="${rule.name}", 日期=${checkDateStr}, ${checkType}, 成功=${result.success}, 更新=${result.updated}`);
            }
          } catch (error) {
            console.error(`补执行失败: 规则="${rule.name}", 日期=${checkDateStr}, ${checkType}`, error);
          }
        }
      }
    }

    console.log(`[${new Date().toISOString()}] 补执行检查完成`);
  } catch (error) {
    console.error(`[${new Date().toISOString()}] 补执行自动填充错误:`, error);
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
    // 晨检任务 - 每5分钟检查一次是否需要执行（降低频率，避免过度消耗资源）
    morningTask = cron.schedule('*/5 * * * *', async () => {
      await executeAutoFill('morning');
    });
    console.log('[Scheduler] 晨检任务已启动（每5分钟检查一次，容差±30分钟）');

    // 午检任务 - 每5分钟检查一次是否需要执行
    noonTask = cron.schedule('*/5 * * * *', async () => {
      await executeAutoFill('noon');
    });
    console.log('[Scheduler] 午检任务已启动（每5分钟检查一次，容差±30分钟）');

    // 晚检任务 - 每5分钟检查一次是否需要执行
    eveningTask = cron.schedule('*/5 * * * *', async () => {
      await executeAutoFill('evening');
    });
    console.log('[Scheduler] 晚检任务已启动（每5分钟检查一次，容差±30分钟）');

    // 补执行任务 - 每小时执行一次，检查并补执行过去7天内未执行的任务
    catchUpTask = cron.schedule('0 * * * *', async () => {
      await catchUpMissedAutoFill();
    });
    console.log('[Scheduler] 补执行任务已启动（每小时检查过去7天）');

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
  if (catchUpTask) {
    catchUpTask.stop();
    catchUpTask = null;
  }
  initialized = false;
  console.log('定时任务管理器已停止');
}

/**
 * 导出补执行函数，供外部手动调用
 */
export { catchUpMissedAutoFill };

/**
 * 获取定时任务状态
 */
export function getSchedulerStatus() {
  return {
    initialized,
    morningTaskRunning: morningTask !== null,
    noonTaskRunning: noonTask !== null,
    eveningTaskRunning: eveningTask !== null,
    catchUpTaskRunning: catchUpTask !== null,
    timeToleranceMinutes: TIME_TOLERANCE_MINUTES,
  };
}
