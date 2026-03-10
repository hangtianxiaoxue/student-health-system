import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/session';
import { initializeScheduler, getSchedulerStatus } from '@/lib/scheduler';

/**
 * 初始化定时任务
 * 注意：POST 方法用于手动初始化（需要校医权限）
 * 开机自动初始化请使用 GET 方法或 /api/_health/init-scheduler 接口
 */
export async function POST(request: NextRequest) {
  try {
    // 检查是否为内部调用（用于系统初始化）
    const url = new URL(request.url);
    const internalCall = url.searchParams.get('internal') === 'true';

    // 内部调用不需要权限验证
    if (!internalCall) {
      const user = await getSession();
      
      if (!user || user.role !== 'doctor') {
        return NextResponse.json(
          { success: false, error: '权限不足' },
          { status: 403 }
        );
      }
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
