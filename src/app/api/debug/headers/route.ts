import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  // 获取所有的请求头
  const headers: Record<string, string> = {};
  request.headers.forEach((value, key) => {
    headers[key] = value;
  });

  // 获取所有的Cookie
  const allCookies = request.cookies.getAll();

  const response = {
    timestamp: new Date().toISOString(),
    method: request.method,
    url: request.url,
    headers: headers,
    cookies: {
      all: allCookies.map(c => ({
        name: c.name,
        value: c.value ? c.value.substring(0, 50) + (c.value.length > 50 ? '...' : '') : '(empty)',
        length: c.value?.length || 0,
      })),
      sessionCookie: allCookies.find(c => c.name === 'session') ? {
        exists: true,
        value: allCookies.find(c => c.name === 'session')?.value?.substring(0, 50) + '...',
        length: allCookies.find(c => c.name === 'session')?.value?.length || 0,
      } : {
        exists: false,
      },
    },
    cookieHeader: request.headers.get('cookie'),
    userAgent: request.headers.get('user-agent'),
  };

  // 设置测试Cookie
  const testResponse = NextResponse.json(response);
  testResponse.cookies.set('test_cookie', 'test_value_' + Date.now(), {
    httpOnly: false,
    path: '/',
    maxAge: 60,
  });

  // 添加Set-Cookie头用于测试
  testResponse.headers.append(
    'Set-Cookie',
    'test_header_cookie=test_header_value_' + Date.now() + '; Path=/; Max-Age=60'
  );

  console.log('Debug headers - Request received');
  console.log('Debug headers - Cookie header:', request.headers.get('cookie'));
  console.log('Debug headers - Cookies count:', allCookies.length);

  return testResponse;
}
