import { cookies } from 'next/headers';
import { verifyPassword } from './auth';
import { userManager } from '@/storage/database';

export interface SessionUser {
  id: string;
  username: string;
  role: 'doctor' | 'teacher';
  name: string;
  phone?: string;
  classId?: string;
}

const SESSION_COOKIE_NAME = 'session_token';
const SESSION_MAX_AGE = 60 * 60 * 24; // 24小时

// 简单的会话存储（生产环境应该使用 Redis 等更可靠的方式）
const sessionStore = new Map<string, SessionUser>();

export async function createSession(user: SessionUser): Promise<string> {
  const token = generateToken();
  sessionStore.set(token, user);
  
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: SESSION_MAX_AGE,
    path: '/',
  });
  
  return token;
}

export async function getSession(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  
  if (!token) {
    return null;
  }
  
  return sessionStore.get(token) || null;
}

export async function clearSession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  
  if (token) {
    sessionStore.delete(token);
  }
  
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

function generateToken(): string {
  return Buffer.from(`${Date.now()}-${Math.random()}`).toString('base64');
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
