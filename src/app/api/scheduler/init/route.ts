import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/session';
import { initializeScheduler, getSchedulerStatus } from '@/lib/scheduler';

/**
 * 初始化定时任务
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

    await initializeScheduler();

    const status = getSchedulerStatus();

    return NextResponse.json({
      success: true,
      message: '定时任务已初始化',
      status,
    });
  } catch (error) {
    console.error('Initialize scheduler error:', error);
    return NextResponse.json(
      { success: false, error: '初始化定时任务失败：' + (error as Error).message },
      { status: 500 }
    );
  }
}

/**
 * 获取定时任务状态
 */
export async function GET() {
  try {
    const status = getSchedulerStatus();

    return NextResponse.json({
      success: true,
      status,
    });
  } catch (error) {
    console.error('Get scheduler status error:', error);
    return NextResponse.json(
      { success: false, error: '获取定时任务状态失败' },
      { status: 500 }
    );
  }
}
