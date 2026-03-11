import { NextRequest, NextResponse } from 'next/server';

/**
 * 手动触发补执行任务（已废弃）
 * 
 * 说明：此接口已废弃，不再需要手动补执行
 * 现在改为登录时自动填充，不再遗漏任务
 */
export async function POST(request: NextRequest) {
  return NextResponse.json({
    success: true,
    message: '补执行功能已废弃，现在使用登录时自动填充的方式，不会遗漏任务',
  });
}
