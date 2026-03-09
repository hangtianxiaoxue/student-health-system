import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/session';

/**
 * 调试API：测试API是否正常工作
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getSession(request);

    console.log('[Debug Test API] Session check:', user ? `User: ${user.username}` : 'No session');
    console.log('[Debug Test API] Cookies:', request.cookies.getAll());

    return NextResponse.json({
      success: true,
      message: 'API测试成功',
      timestamp: new Date().toISOString(),
      hasSession: !!user,
      user: user ? {
        username: user.username,
        role: user.role,
      } : null,
      cookies: request.cookies.getAll().map(c => ({
        name: c.name,
        value: c.value ? '*** exists ***' : '*** empty ***',
      })),
    });
  } catch (error) {
    console.error('[Debug Test API] Error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : '测试失败',
      },
      { status: 500 }
    );
  }
}
