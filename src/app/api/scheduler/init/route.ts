import { NextRequest, NextResponse } from 'next/server';

/**
 * 初始化定时任务（已废弃）
 * 
 * 说明：此接口已废弃，不再使用定时填充功能
 * 现在使用登录时自动填充的方式
 */
export async function POST(request: NextRequest) {
  return NextResponse.json({
    success: true,
    message: '定时填充功能已废弃，现在使用登录时自动填充的方式',
  });
}
