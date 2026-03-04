import { NextRequest, NextResponse } from 'next/server';
import { userManager } from '@/storage/database';
import { getSession } from '@/lib/session';

export async function POST(request: NextRequest) {
  try {
    const user = await getSession();
    
    if (!user) {
      return NextResponse.json(
        { success: false, error: '未登录' },
        { status: 401 }
      );
    }

    // 只有校医可以创建测试班主任
    if (user.role !== 'doctor') {
      return NextResponse.json(
        { success: false, error: '权限不足，只有校医可以创建测试班主任账号' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { name } = body;

    if (!name) {
      return NextResponse.json(
        { success: false, error: '请提供班主任姓名' },
        { status: 400 }
      );
    }

    // 检查用户是否已存在
    const existingUser = await userManager.getUserByUsername(name);
    if (existingUser) {
      return NextResponse.json(
        { success: false, error: '该班主任账号已存在' },
        { status: 400 }
      );
    }

    // 创建测试班主任用户
    const testUser = await userManager.createUser({
      username: name,
      password: '123456', // 统一密码
      role: 'teacher',
      name,
      phone: '13800138000', // 默认手机号
      classId: 'test-class', // 默认班级ID
      isActive: true,
    });

    return NextResponse.json({
      success: true,
      message: '测试班主任账号创建成功',
      user: {
        name: testUser.name,
        username: testUser.username,
        role: testUser.role,
        phone: testUser.phone,
        classId: testUser.classId,
      },
      loginInfo: {
        name: name,
        password: '123456',
      },
    });
  } catch (error) {
    console.error('Create test teacher error:', error);
    return NextResponse.json(
      { success: false, error: '创建测试班主任失败：' + (error as Error).message },
      { status: 500 }
    );
  }
}
