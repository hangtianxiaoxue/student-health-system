import { NextResponse } from 'next/server';
import { userManager } from '@/storage/database';

export async function GET() {
  try {
    const users = await userManager.getUsers();
    return NextResponse.json({
      success: true,
      count: users.length,
      users: users.map((u) => ({
        id: u.id,
        username: u.username,
        role: u.role,
        name: u.name,
        classId: u.classId,
        isActive: u.isActive,
      })),
    });
  } catch (error) {
    console.error('List users error:', error);
    return NextResponse.json(
      { success: false, error: '获取用户列表失败' },
      { status: 500 }
    );
  }
}
