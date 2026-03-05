import { NextRequest, NextResponse } from 'next/server';
import { ensureServiceInitialized } from '@/lib/service-init';

/**
 * 全局初始化中间件
 * 在服务启动后第一次请求时自动初始化定时任务
 * 不需要认证，用于服务启动时自动初始化
 */
export async function GET(request: NextRequest) {
  try {
    await ensureServiceInitialized();
    return NextResponse.json({
      success: true,
      message: '服务已初始化',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('初始化服务失败:', error);
    return NextResponse.json(
      {
        success: false,
        error: '初始化服务失败',
        message: (error as Error).message,
      },
      { status: 500 }
    );
  }
}

/**
 * POST方法也可以触发初始化
 */
export async function POST(request: NextRequest) {
  return GET(request);
}
