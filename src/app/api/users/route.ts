import { NextRequest, NextResponse } from 'next/server';
import { userManager } from '@/storage/database';
import { getSession } from '@/lib/session';
import type { User } from '@/storage/database/shared/schema';

/**
 * 用户管理API
 * 权限控制：
 * - 校医：可以查看、创建、修改、删除所有用户
 * - 班主任：只能查看本班用户和自己，只能修改自己的信息，不能创建/删除用户
 */

export async function GET(request: NextRequest) {
  try {
    const user = await getSession();
    
    if (!user) {
      return NextResponse.json(
        { success: false, error: '未登录' },
        { status: 401 }
      );
    }

    const searchParams = request.nextUrl.searchParams;
    const role = searchParams.get('role');

    let users = await userManager.getUsers({ limit: 10000 });

    // 根据角色过滤
    if (role) {
      users = users.filter(u => u.role === role);
    }

    // 权限控制
    if (user.role === 'teacher') {
      // 班主任只能看到自己和本班的所有班主任
      users = users.filter(u => 
        u.id === user.id || 
        (u.role === 'teacher' && u.classId === user.classId)
      );
    }

    // 不返回密码字段
    const usersWithoutPassword = users.map(({ password, ...userWithoutPassword }) => userWithoutPassword);

    return NextResponse.json({ success: true, data: usersWithoutPassword } as { success: boolean; data: Omit<User, 'password'>[] });
  } catch (error) {
    console.error('Get users error:', error);
    return NextResponse.json(
      { success: false, error: '获取用户列表失败' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getSession();
    
    if (!user) {
      return NextResponse.json(
        { success: false, error: '未登录' },
        { status: 401 }
      );
    }

    // 只有校医可以创建用户
    if (user.role !== 'doctor') {
      return NextResponse.json(
        { success: false, error: '权限不足，只有校医可以创建用户' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { username, password, name, role, classId, phone } = body;

    if (!username || !password || !name || !role) {
      return NextResponse.json(
        { success: false, error: '缺少必要字段：username, password, name, role' },
        { status: 400 }
      );
    }

    // 检查用户名是否已存在
    const existingUser = await userManager.getUserByUsername(username);
    if (existingUser) {
      return NextResponse.json(
        { success: false, error: '用户名已存在' },
        { status: 400 }
      );
    }

    const newUser = await userManager.createUser({
      username,
      password,
      name,
      role,
      classId: role === 'teacher' ? classId : null,
      phone,
      isActive: true,
    });

    // 不返回密码字段
    const { password: _, ...userWithoutPassword } = newUser;

    return NextResponse.json({ success: true, data: userWithoutPassword });
  } catch (error) {
    console.error('Create user error:', error);
    return NextResponse.json(
      { success: false, error: '创建用户失败' },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const user = await getSession();
    
    if (!user) {
      return NextResponse.json(
        { success: false, error: '未登录' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { id, ...updateData } = body;

    if (!id) {
      return NextResponse.json(
        { success: false, error: '缺少用户ID' },
        { status: 400 }
      );
    }

    // 获取目标用户
    const targetUser = await userManager.getUserById(id);
    if (!targetUser) {
      return NextResponse.json(
        { success: false, error: '用户不存在' },
        { status: 404 }
      );
    }

    // 权限控制
    if (user.role === 'teacher') {
      // 班主任只能修改自己的信息
      if (user.id !== id) {
        return NextResponse.json(
          { success: false, error: '权限不足，只能修改自己的信息' },
          { status: 403 }
        );
      }

      // 班主任不能修改自己的角色
      if (updateData.role && updateData.role !== user.role) {
        return NextResponse.json(
          { success: false, error: '权限不足，不能修改角色' },
          { status: 403 }
        );
      }

      // 班主任不能修改自己的班级
      if (updateData.classId && updateData.classId !== user.classId) {
        return NextResponse.json(
          { success: false, error: '权限不足，不能修改班级' },
          { status: 403 }
        );
      }
    }

    // 校医可以修改所有用户，但不能修改其他校医的角色
    if (user.role === 'doctor' && targetUser.role === 'doctor' && targetUser.id !== user.id) {
      return NextResponse.json(
        { success: false, error: '权限不足，不能修改其他校医的信息' },
        { status: 403 }
      );
    }

    const updatedUser = await userManager.updateUser(id, updateData);

    if (!updatedUser) {
      return NextResponse.json(
        { success: false, error: '更新用户失败' },
        { status: 500 }
      );
    }

    // 不返回密码字段
    const { password: _, ...userWithoutPassword } = updatedUser;

    return NextResponse.json({ success: true, data: userWithoutPassword });
  } catch (error) {
    console.error('Update user error:', error);
    return NextResponse.json(
      { success: false, error: '更新用户失败' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const user = await getSession();
    
    if (!user) {
      return NextResponse.json(
        { success: false, error: '未登录' },
        { status: 401 }
      );
    }

    const searchParams = request.nextUrl.searchParams;
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json(
        { success: false, error: '缺少用户ID' },
        { status: 400 }
      );
    }

    // 只有校医可以删除用户
    if (user.role !== 'doctor') {
      return NextResponse.json(
        { success: false, error: '权限不足，只有校医可以删除用户' },
        { status: 403 }
      );
    }

    // 获取目标用户
    const targetUser = await userManager.getUserById(id);
    if (!targetUser) {
      return NextResponse.json(
        { success: false, error: '用户不存在' },
        { status: 404 }
      );
    }

    // 不能删除自己
    if (targetUser.id === user.id) {
      return NextResponse.json(
        { success: false, error: '不能删除自己' },
        { status: 400 }
      );
    }

    // 不能删除其他校医
    if (targetUser.role === 'doctor') {
      return NextResponse.json(
        { success: false, error: '权限不足，不能删除校医' },
        { status: 403 }
      );
    }

    await userManager.deleteUser(id);

    return NextResponse.json({ success: true, message: '删除成功' });
  } catch (error) {
    console.error('Delete user error:', error);
    return NextResponse.json(
      { success: false, error: '删除用户失败' },
      { status: 500 }
    );
  }
}
