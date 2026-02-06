import { NextRequest, NextResponse } from 'next/server';

/**
 * 测试统计API的调试接口
 */
export async function GET(request: NextRequest) {
  try {
    // 测试调用stats API
    const statsResponse = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api/stats`, {
      headers: {
        cookie: request.headers.get('cookie') || '',
      },
    });

    const statsData = await statsResponse.json();

    return NextResponse.json({
      success: true,
      message: '测试完成',
      testResult: statsData,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : '测试失败',
      },
      { status: 500 }
    );
  }
}
