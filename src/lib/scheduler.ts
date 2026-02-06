/**
 * 定时任务管理器
 * 负责管理自动填充规则的定时执行
 */

import * as cron from 'node-cron';
import { autoFillRuleManager, healthRecordManager, studentManager } from '@/storage/database';

// 定时任务实例
let morningTask: cron.ScheduledTask | null = null;
let noonTask: cron.ScheduledTask | null = null;
let eveningTask: cron.ScheduledTask | null = null;

// 是否已初始化
let initialized = false;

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

    // 获取今天的日期
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];
    const currentHour = today.getHours();
    const currentMinute = today.getMinutes();

    let totalProcessed = 0;
    let totalSuccess = 0;
    let totalSkipped = 0;

    // 遍历所有启用的规则
    for (const rule of activeRules) {
      // 检查年份是否匹配
      if (rule.year !== today.getFullYear()) {
        continue;
      }

      // 检查今天是否在规则定义的日期范围内
      const ruleDates = (rule.dates as string[]).map(d => {
        const date = new Date(d);
        return date.toISOString().split('T')[0];
      });

      if (!ruleDates.includes(todayStr)) {
        continue;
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

      // 检查当前时间是否在规则时间的容差范围内（±5分钟）
      const [ruleHour, ruleMinute] = ruleTime.split(':').map(Number);
      const ruleTimeInMinutes = ruleHour * 60 + ruleMinute;
      const currentTimeInMinutes = currentHour * 60 + currentMinute;
      const timeDiff = Math.abs(currentTimeInMinutes - ruleTimeInMinutes);

      if (timeDiff > 5) {
        continue;
      }

      // 获取规则指定的班级的所有学生
      const students = [];
      for (const classId of classIds) {
        const classStudents = await studentManager.getStudentsByClass(classId);
        students.push(...classStudents);
      }

      if (students.length === 0) {
        continue;
      }

      // 生成自动填充记录
      const records = students.map(student => ({
        studentId: student.id,
        date: todayStr,
        checkType,
        healthStatus: 'normal',  // 默认为正常
        disposition: '正常',
        symptoms: '',
      }));

      // 调用自动填充API
      const response = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:5000'}/api/auto-fill/execute`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ records }),
      });

      if (response.ok) {
        const result = await response.json();
        totalProcessed += result.total;
        totalSuccess += result.successCount + result.updatedCount;
        totalSkipped += result.skippedCount;
        console.log(`[${new Date().toISOString()}] 规则 "${rule.name}" 执行成功: 成功 ${result.successCount + result.updatedCount} 条, 跳过 ${result.skippedCount} 条`);
      } else {
        console.error(`[${new Date().toISOString()}] 规则 "${rule.name}" 执行失败`);
      }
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
  if (initialized) {
    console.log('定时任务已初始化');
    return;
  }

  console.log('初始化定时任务管理器...');

  // 晨检任务 - 每分钟检查一次是否需要执行
  morningTask = cron.schedule('* * * * *', async () => {
    await executeAutoFill('morning');
  });

  // 午检任务 - 每分钟检查一次是否需要执行
  noonTask = cron.schedule('* * * * *', async () => {
    await executeAutoFill('noon');
  });

  // 晚检任务 - 每分钟检查一次是否需要执行
  eveningTask = cron.schedule('* * * * *', async () => {
    await executeAutoFill('evening');
  });

  initialized = true;
  console.log('定时任务管理器初始化完成');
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
