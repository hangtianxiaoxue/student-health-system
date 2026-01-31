import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/session';

export async function GET(request: NextRequest) {
  try {
    const user = await getSession(request);
    
    return NextResponse.json({
      success: true,
      authenticated: !!user,
      user: user || null,
      cookies: Object.fromEntries(
        request.cookies.getAll().map(c => [c.name, c.value ? '***' : 'empty'])
      ),
    });
  } catch (error) {
    console.error('Check auth error:', error);
    return NextResponse.json(
      { success: false, error: '检查登录状态失败' },
      { status: 500 }
    );
  }
}
