import { NextResponse } from 'next/server';
import { userManager } from '@/storage/database';

export async function POST(request: Request) {
  try {
    const { username, password, role, name, classId } = await request.json();

    if (!username || !password || !role || !name) {
      return NextResponse.json({
        success: false,
        message: '缺少必填字段',
      });
    }

    // 检查用户是否已存在
    const existingUser = await userManager.getUserByUsername(username);
    if (existingUser) {
      return NextResponse.json({
        success: false,
        message: '用户已存在',
      });
    }

    // 创建用户（userManager.createUser 会自动哈希密码）
    const user = await userManager.createUser({
      username,
      password,
      role,
      name,
      classId: role === 'teacher' ? classId : null,
      isActive: true,
    });

    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        username: user.username,
        role: user.role,
        name: user.name,
        classId: user.classId,
        isActive: user.isActive,
      },
    });
  } catch (error) {
    console.error('Create user error:', error);
    return NextResponse.json(
      { success: false, error: error?.toString() },
      { status: 500 }
    );
  }
}
