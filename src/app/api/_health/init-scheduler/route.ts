import { NextResponse } from 'next/server';
import { initializeScheduler } from '@/lib/scheduler';

/**
 * 系统内部初始化接口（无需权限）
 * 用于服务器启动时自动初始化定时任务
 * 此接口仅供系统内部使用，不应暴露给用户
 */
export async function POST() {
  try {
    await initializeScheduler();
    
    return NextResponse.json({
      success: true,
      message: '定时任务初始化成功',
    });
  } catch (error) {
    console.error('[System Init] 定时任务初始化失败:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: '定时任务初始化失败：' + (error as Error).message 
      },
      { status: 500 }
    );
  }
}
