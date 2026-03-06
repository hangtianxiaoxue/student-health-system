/**
 * 服务启动初始化脚本
 * 在服务启动时自动执行，初始化定时任务等系统组件
 */

import { initializeScheduler } from './scheduler';

let initPromise: Promise<void> | null = null;

/**
 * 初始化服务
 * 只执行一次，避免重复初始化
 */
export async function initializeService() {
  if (initPromise) {
    return initPromise;
  }

  initPromise = (async () => {
    console.log('='.repeat(60));
    console.log('开始初始化服务...');
    console.log('='.repeat(60));

    try {
      // 1. 初始化定时任务（自动填充）
      console.log('[1/3] 初始化定时任务...');
      await initializeScheduler();
      console.log('✓ 定时任务初始化完成');

      console.log('='.repeat(60));
      console.log('服务初始化完成');
      console.log('='.repeat(60));
    } catch (error) {
      console.error('服务初始化失败:', error);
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
