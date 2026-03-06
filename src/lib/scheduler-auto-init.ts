/**
 * 定时任务自动初始化模块
 * 在应用启动时自动初始化定时任务
 */

import { initializeScheduler } from './scheduler';
import { userManager } from '@/storage/database';

// 是否已初始化
let initialized = false;
let initPromise: Promise<void> | null = null;

/**
 * 自动初始化定时任务
 * 在应用启动时调用，确保定时任务正常运行
 */
export async function autoInitializeScheduler(): Promise<boolean> {
  // 如果已经在初始化，等待初始化完成
  if (initPromise) {
    await initPromise;
    return initialized;
  }

  // 如果已经初始化完成，直接返回
  if (initialized) {
    return true;
  }

  // 开始初始化
  initPromise = (async () => {
    try {
      console.log('[Scheduler] 开始自动初始化定时任务...');

      // 检查是否有校医账号（定时任务需要校医账号作为执行者）
      const doctorUsers = await userManager.getUsersByRole('doctor');
      if (doctorUsers.length === 0) {
        console.warn('[Scheduler] 警告：没有找到校医账号，定时任务可能无法正常执行');
      } else {
        console.log(`[Scheduler] 找到 ${doctorUsers.length} 个校医账号`);
      }

      // 初始化定时任务
      await initializeScheduler();

      initialized = true;
      console.log('[Scheduler] ✓ 定时任务自动初始化成功');
    } catch (error) {
      console.error('[Scheduler] 定时任务自动初始化失败:', error);
      initialized = false;
    } finally {
      initPromise = null;
    }
  })();

  return initPromise.then(() => initialized);
}

/**
 * 获取初始化状态
 */
export function isSchedulerInitialized(): boolean | null {
  if (initPromise !== null) {
    return null; // 正在初始化中
  }
  return initialized;
}

/**
 * 重置初始化状态（用于测试）
 */
export function resetSchedulerInitialization(): void {
  initialized = false;
  initPromise = null;
}
