import { NextResponse } from 'next/server';
import { userManager } from '@/storage/database';

export async function POST(request: Request) {
  try {
    const { username } = await request.json();

    if (!username) {
      return NextResponse.json({
        success: false,
        message: '缺少用户名',
      });
    }

    // 获取用户
    const user = await userManager.getUserByUsername(username);
    if (!user) {
      return NextResponse.json({
        success: false,
        message: '用户不存在',
      });
    }

    // 删除用户
    const deleted = await userManager.deleteUser(user.id);

    return NextResponse.json({
      success: true,
      deleted,
    });
  } catch (error) {
    console.error('Delete user error:', error);
    return NextResponse.json(
      { success: false, error: error?.toString() },
      { status: 500 }
    );
  }
}
