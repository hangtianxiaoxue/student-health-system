import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/session';
import { catchUpMissedAutoFill } from '@/lib/scheduler';

/**
 * 手动触发补执行任务
 * 用于补执行过去7天内遗漏的自动填充任务
 */
export async function POST(request: NextRequest) {
  try {
    // 验证用户权限（只有校医可以手动触发）
    const user = await getSession(request);
    
    if (!user || user.role !== 'doctor') {
      return NextResponse.json(
        { success: false, error: '权限不足，只有校医可以手动触发补执行' },
        { status: 403 }
      );
    }

    // 执行补执行任务
    await catchUpMissedAutoFill();

    return NextResponse.json({
      success: true,
      message: '补执行任务已启动',
    });
  } catch (error) {
    console.error('手动触发补执行任务错误:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: '补执行任务失败：' + (error as Error).message 
      },
      { status: 500 }
    );
  }
}
