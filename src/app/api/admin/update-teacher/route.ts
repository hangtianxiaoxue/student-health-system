import { NextRequest, NextResponse } from 'next/server';
import { userManager, classManager } from '@/storage/database';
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

    // 只有校医可以修改班主任信息
    if (user.role !== 'doctor') {
      return NextResponse.json(
        { success: false, error: '权限不足，只有校医可以修改班主任信息' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { oldName, oldPhone, newInfo } = body;

    if (!oldName || !oldPhone || !newInfo) {
      return NextResponse.json(
        { success: false, error: '请提供完整的参数' },
        { status: 400 }
      );
    }

    const { name, phone, className, classId } = newInfo;

    if (!name || !phone || !className) {
      return NextResponse.json(
        { success: false, error: '请提供完整的班主任信息' },
        { status: 400 }
      );
    }

    // 查找要更新的用户
    const existingUser = await userManager.getUserByUsername(oldName);
    if (!existingUser) {
      return NextResponse.json(
        { success: false, error: '班主任不存在' },
        { status: 404 }
      );
    }

    // 验证电话是否匹配
    if (existingUser.phone !== oldPhone) {
      return NextResponse.json(
        { success: false, error: '班主任信息不匹配' },
        { status: 400 }
      );
    }

    // 查找班级
    const classData = await classManager.getClassByName(className);
    if (!classData) {
      return NextResponse.json(
        { success: false, error: `班级 "${className}" 不存在` },
        { status: 400 }
      );
    }

    // 如果修改了姓名，检查新姓名是否已被占用（作为登录名）
    if (name !== oldName) {
      const nameTaken = await userManager.getUserByUsername(name);
      if (nameTaken) {
        return NextResponse.json(
          { success: false, error: `用户名 "${name}" 已被使用` },
          { status: 400 }
        );
      }
    }

    // 更新用户信息
    // 注意：username是登录名，需要直接更新数据库，因为updateUserSchema不包含username
    await userManager.updateUser(existingUser.id, {
      name,
      phone,
      classId: classData.id,
    });

    // 如果修改了姓名，需要同时更新username（登录名）
    if (name !== oldName) {
      const { getDb } = await import('coze-coding-dev-sdk');
      const { users } = await import('@/storage/database/shared/schema');
      const { eq } = await import('drizzle-orm');
      const db = await getDb();
      await db
        .update(users)
        .set({ username: name, updatedAt: new Date() })
        .where(eq(users.id, existingUser.id));
    }

    return NextResponse.json({
      success: true,
      message: '班主任信息更新成功',
    });
  } catch (error) {
    console.error('Update teacher error:', error);
    return NextResponse.json(
      { success: false, error: '更新班主任信息失败' },
      { status: 500 }
    );
  }
}
