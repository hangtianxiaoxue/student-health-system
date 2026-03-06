/**
 * 服务启动初始化脚本
 * 在服务启动时自动执行，初始化定时任务等系统组件
 */

import { initializeScheduler } from './scheduler';
import { userManager } from '@/storage/database';

let initPromise: Promise<void> | null = null;
let initialized = false;

/**
 * 初始化服务
 * 只执行一次，避免重复初始化
 */
export async function initializeService() {
  // 如果已经在初始化，等待初始化完成
  if (initPromise) {
    return initPromise;
  }

  // 如果已经初始化完成，直接返回
  if (initialized) {
    return Promise.resolve();
  }

  initPromise = (async () => {
    console.log('='.repeat(60));
    console.log('开始初始化服务...');
    console.log('='.repeat(60));

    try {
      // 0. 检查校医账号（定时任务需要校医账号作为执行者）
      console.log('[0/3] 检查校医账号...');
      const doctorUsers = await userManager.getUsersByRole('doctor');
      if (doctorUsers.length === 0) {
        console.warn('⚠ [警告] 没有找到校医账号，定时任务可能无法正常执行');
      } else {
        console.log(`✓ 找到 ${doctorUsers.length} 个校医账号`);
      }

      // 1. 初始化定时任务（自动填充）
      console.log('[1/3] 初始化定时任务（自动填充）...');
      await initializeScheduler();
      console.log('✓ 定时任务初始化完成');

      initialized = true;
      console.log('='.repeat(60));
      console.log('✓ 服务初始化完成');
      console.log('='.repeat(60));
    } catch (error) {
      console.error('✗ 服务初始化失败:', error);
      throw error;
    }
  })();

  return initPromise;
}

/**
 * 确保服务已初始化（用于 API 路由中调用）
 */
export async function ensureServiceInitialized() {
  return initializeService();
}

/**
 * 检查服务是否已初始化
 */
export function isServiceInitialized(): boolean {
  return initialized;
}

/**
 * 重置初始化状态（用于测试或重新初始化）
 */
export function resetServiceInitialization(): void {
  initialized = false;
  initPromise = null;
}
