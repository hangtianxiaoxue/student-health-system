import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/session';
import { verifyPassword } from '@/lib/auth';

/**
 * 验证当前密码
 * 用于修改密码时的密码验证
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getSession();
    
    if (!user) {
      return NextResponse.json(
        { success: false, error: '未登录' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { password } = body;

    if (!password) {
      return NextResponse.json(
        { success: false, error: '请输入密码' },
        { status: 400 }
      );
    }

    // 获取用户信息（包含密码哈希）
    const { userManager } = await import('@/storage/database');
    const userData = await userManager.getUserById(user.id);

    if (!userData) {
      return NextResponse.json(
        { success: false, error: '用户不存在' },
        { status: 404 }
      );
    }

    // 验证密码
    const isValid = await verifyPassword(password, userData.password);

    if (isValid) {
      return NextResponse.json({ success: true });
    } else {
      return NextResponse.json(
        { success: false, error: '密码错误' },
        { status: 401 }
      );
    }
  } catch (error) {
    console.error('Verify password error:', error);
    return NextResponse.json(
      { success: false, error: '验证失败' },
      { status: 500 }
    );
  }
}
