import { cookies } from 'next/headers';
import { verifyPassword } from './auth';
import { userManager } from '@/storage/database';
import { NextRequest } from 'next/server';

export interface SessionUser {
  id: string;
  username: string;
  role: 'doctor' | 'teacher';
  name: string;
  phone?: string;
  classId?: string;
}

const SESSION_COOKIE_NAME = 'session';
const SESSION_MAX_AGE = 60 * 60 * 24 * 30; // 30天

export async function createSession(user: SessionUser): Promise<void> {
  const sessionData = JSON.stringify(user);
  const encodedData = Buffer.from(sessionData).toString('base64');
  
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, encodedData, {
    httpOnly: true,
    secure: false, // 开发环境需要设为 false
    sameSite: 'lax',
    maxAge: SESSION_MAX_AGE,
    path: '/',
  });
}

export async function getSession(request?: NextRequest): Promise<SessionUser | null> {
  let sessionCookie: string | undefined;
  
  if (request) {
    // 从 request.cookies 获取（用于 API 路由）
    sessionCookie = request.cookies.get(SESSION_COOKIE_NAME)?.value;
    console.log('getSession - From request.cookies:', sessionCookie ? 'Found' : 'Not found');
  } else {
    // 从 cookies() 函数获取（用于服务器组件）
    const cookieStore = await cookies();
    sessionCookie = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    console.log('getSession - From cookies():', sessionCookie ? 'Found' : 'Not found');
  }
  
  if (!sessionCookie) {
    console.log('getSession - No session cookie');
    return null;
  }
  
  try {
    const decodedData = Buffer.from(sessionCookie, 'base64').toString('utf-8');
    const user = JSON.parse(decodedData) as SessionUser;
    console.log('getSession - User:', user.username, user.role);
    return user;
  } catch (error) {
    // Session解析失败，可能是因为session已损坏或过期
    // 使用warn而不是error，避免在控制台显示红色错误
    console.warn('Session解析失败，需要重新登录:', error instanceof Error ? error.message : 'Unknown error');
    return null;
  }
}

export async function clearSession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function login(
  username: string,
  password: string,
  role: string,
  classId?: string
): Promise<{ success: boolean; user?: SessionUser; error?: string }> {
  try {
    const user = await userManager.getUserByUsername(username);
    
    if (!user) {
      return { success: false, error: '用户名或密码错误' };
    }
    
    if (!user.isActive) {
      return { success: false, error: '账号已被禁用' };
    }
    
    // 检查角色是否匹配
    if (user.role !== role) {
      return { success: false, error: '角色不匹配' };
    }
    
    // 对于班主任，验证班级
    if (role === 'teacher' && user.classId) {
      if (classId && user.classId !== classId) {
        return { success: false, error: '班级不匹配' };
      }
    }
    
    const isValidPassword = await verifyPassword(password, user.password);
    
    if (!isValidPassword) {
      return { success: false, error: '用户名或密码错误' };
    }
    
    const sessionUser: SessionUser = {
      id: user.id,
      username: user.username,
      role: user.role as 'doctor' | 'teacher',
      name: user.name,
      phone: user.phone || undefined,
      classId: user.classId || undefined,
    };
    
    await createSession(sessionUser);
    
    return { success: true, user: sessionUser };
  } catch (error) {
    console.error('Login error:', error);
    return { success: false, error: '登录失败，请稍后重试' };
  }
}

// 权限检查
export function hasPermission(user: SessionUser, permission: string): boolean {
  // 校医拥有所有权限
  if (user.role === 'doctor') {
    return true;
  }
  
  // 班主任只有查看和管理本班级的权限
  if (user.role === 'teacher') {
    const teacherPermissions = [
      'view:overview',
      'view:health-records',
      'edit:health-records',
      'view:query',
      'edit:own-class',
    ];
    return teacherPermissions.includes(permission);
  }
  
  return false;
}

export function canAccessAllData(user: SessionUser): boolean {
  return user.role === 'doctor';
}

export function canAccessClass(user: SessionUser, classId: string): boolean {
  if (user.role === 'doctor') {
    return true;
  }
  return user.role === 'teacher' && user.classId === classId;
}
