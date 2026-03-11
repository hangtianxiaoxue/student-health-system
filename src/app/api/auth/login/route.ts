import { NextRequest, NextResponse } from 'next/server';
import { login } from '@/lib/session';
import { userManager } from '@/storage/database';
import { verifyPassword } from '@/lib/auth';
import { autoFillTodayRecords } from '@/lib/auto-fill';

const SESSION_COOKIE_NAME = 'session';
const SESSION_MAX_AGE = 60 * 60 * 24; // 24小时

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { username, password, role, classId } = body;
    
    if (!username || !password || !role) {
      return NextResponse.json(
        { success: false, error: '请填写完整的登录信息' },
        { status: 400 }
      );
    }
    
    // 班主任登录：通过姓名查找用户，密码统一为123456
    if (role === 'teacher') {
      console.log('[Teacher Login] Searching for teacher with name:', username);
      
      // 通过姓名查找用户
      const teachers = await userManager.searchUsers(username);
      console.log('[Teacher Login] Found users:', teachers.length);
      console.log('[Teacher Login] User details:', teachers.map(u => ({ 
        id: u.id, 
        username: u.username, 
        name: u.name, 
        role: u.role,
        isActive: u.isActive 
      })));
      
      const teacher = teachers.find(u => u.role === 'teacher' && u.name === username);
      
      console.log('[Teacher Login] Matched teacher:', teacher ? 'YES' : 'NO');
      if (teacher) {
        console.log('[Teacher Login] Matched teacher details:', { 
          id: teacher.id, 
          name: teacher.name, 
          role: teacher.role,
          isActive: teacher.isActive,
          classId: teacher.classId 
        });
      }
      
      if (!teacher) {
        console.log('[Teacher Login] No teacher found with name:', username);
        return NextResponse.json(
          { success: false, error: '班主任姓名不存在' },
          { status: 401 }
        );
      }
      
      if (!teacher.isActive) {
        return NextResponse.json(
          { success: false, error: '账号已被禁用' },
          { status: 401 }
        );
      }
      
      // 验证统一密码
      if (password !== '123456') {
        return NextResponse.json(
          { success: false, error: '密码错误' },
          { status: 401 }
        );
      }
      
      // 使用找到的teacher用户
      var user = teacher;
    } else {
      // 校医登录：通过用户名查找并验证密码
      const dbUser = await userManager.getUserByUsername(username);
      
      if (!dbUser) {
        return NextResponse.json(
          { success: false, error: '用户名或密码错误' },
          { status: 401 }
        );
      }
      
      if (!dbUser.isActive) {
        return NextResponse.json(
          { success: false, error: '账号已被禁用' },
          { status: 401 }
        );
      }
      
      // 检查角色是否匹配
      if (dbUser.role !== role) {
        return NextResponse.json(
          { success: false, error: '角色不匹配' },
          { status: 401 }
        );
      }
      
      const isValidPassword = await verifyPassword(password, dbUser.password);
      
      if (!isValidPassword) {
        return NextResponse.json(
          { success: false, error: '用户名或密码错误' },
          { status: 401 }
        );
      }
      
      var user = dbUser;
    }
    
    // 自动填充今天的检测记录（在登录成功后自动触发）
    try {
      console.log('[Login API] 开始自动填充今天的检测记录...');
      const autoFillResult = await autoFillTodayRecords();
      console.log('[Login API] 自动填充完成:', autoFillResult);
    } catch (autoFillError) {
      console.error('[Login API] 自动填充失败，但不影响登录:', autoFillError);
      // 自动填充失败不影响登录流程
    }
    
    // 创建 session 用户对象
    const sessionUser = {
      id: user.id,
      username: user.username,
      role: user.role as 'doctor' | 'teacher',
      name: user.name,
      phone: user.phone || undefined,
      classId: user.classId || undefined,
    };
    
    // 创建 session cookie
    const sessionData = JSON.stringify(sessionUser);
    const encodedData = Buffer.from(sessionData).toString('base64');

    console.log('Login API - Setting session cookie');
    console.log('Login API - Session user:', sessionUser);
    console.log('Login API - Encoded session length:', encodedData.length);

    const response = NextResponse.json({ success: true, user: sessionUser });

    // 设置Cookie（使用Next.js的cookies方法）
    response.cookies.set(SESSION_COOKIE_NAME, encodedData, {
      httpOnly: true,
      secure: false, // 开发环境需要设为 false
      sameSite: 'lax',
      maxAge: SESSION_MAX_AGE,
      path: '/',
      domain: undefined, // 让浏览器自动设置
    });

    console.log('Login API - Cookie set successfully');

    // 也可以通过Set-Cookie头设置（备用方案）
    response.headers.append(
      'Set-Cookie',
      `${SESSION_COOKIE_NAME}=${encodedData}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_MAX_AGE}`
    );

    console.log('Login API - Set-Cookie header also added');

    return response;
  } catch (error) {
    console.error('Login API error:', error);
    return NextResponse.json(
      { success: false, error: '服务器错误，请稍后重试' },
      { status: 500 }
    );
  }
}
