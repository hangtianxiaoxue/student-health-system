import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { username, role } = body;

  const sessionUser = {
    id: 'debug-test-id',
    username: username || 'debug_user',
    role: role || 'doctor',
    name: '调试用户',
    phone: '13800000000',
    classId: undefined,
  };

  const sessionData = JSON.stringify(sessionUser);
  const encodedData = Buffer.from(sessionData).toString('base64');

  console.log('Debug set-cookie - Setting cookie for:', sessionUser.username);
  console.log('Debug set-cookie - Encoded data length:', encodedData.length);

  const response = NextResponse.json({
    success: true,
    message: 'Cookie set',
    user: sessionUser,
  });

  // 方法1: 使用 NextResponse.cookies.set
  response.cookies.set('session', encodedData, {
    httpOnly: true,
    secure: false,
    sameSite: 'lax',
    maxAge: 60 * 60 * 24,
    path: '/',
  });

  console.log('Debug set-cookie - Cookie set via cookies.set()');

  // 方法2: 使用 Set-Cookie 头
  response.headers.append(
    'Set-Cookie',
    `session=${encodedData}; Path=/; HttpOnly; SameSite=Lax; Max-Age=86400`
  );

  console.log('Debug set-cookie - Cookie set via Set-Cookie header');

  return response;
}
