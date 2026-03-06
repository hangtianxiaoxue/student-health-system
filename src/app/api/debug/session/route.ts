import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';

export async function GET(request: NextRequest) {
  // 调试信息：打印所有请求信息
  const sessionCookie = request.cookies.get('session');
  const cookieStore = await cookies();
  const allServerCookies = cookieStore.getAll();
  
  return NextResponse.json({
    message: 'Session debug info',
    requestCookie: {
      hasCookie: !!sessionCookie,
      value: sessionCookie?.value?.substring(0, 50) + '...',
    },
    serverCookies: allServerCookies.map(c => ({
      name: c.name,
      value: c.value?.substring(0, 20) + '...',
    })),
    requestHeaders: {
      cookie: request.headers.get('cookie')?.substring(0, 100),
      authorization: request.headers.get('authorization'),
    },
  });
}
