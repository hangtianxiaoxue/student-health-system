import { NextResponse } from 'next/server';
import { userManager } from '@/storage/database';

export async function POST() {
  try {
    // 删除现有用户
    const users = await userManager.getUsers();
    for (const user of users) {
      await userManager.deleteUser(user.id);
    }

    // 创建默认校医账号
    await userManager.createUser({
      username: 'admin',
      password: 'admin123', // createUser 会自动哈希密码
      role: 'doctor',
      name: '校医管理员',
      phone: '13800000000',
      isActive: true,
    });

    // 创建测试班主任账号
    const teacherData = [
      {
        username: 'zhanglaoshi',
        password: '123456', // createUser 会自动哈希密码
        role: 'doctor', // 临时设为 doctor
        name: '张老师',
        phone: '13800001234',
        classId: 'class_1_1',
        isActive: true,
      },
      {
        username: 'lilaoshi',
        password: '123456', // createUser 会自动哈希密码
        role: 'doctor', // 临时设为 doctor
        name: '李老师',
        phone: '13900005678',
        classId: 'class_1_2',
        isActive: true,
      },
    ];

    for (const teacher of teacherData) {
      await userManager.createUser(teacher);
    }

    return NextResponse.json({
      success: true,
      message: '重置成功',
      data: {
        doctor: {
          username: 'admin',
          password: 'admin123',
          role: 'doctor',
          name: '校医管理员',
        },
        teachers: teacherData.map((t) => ({
          username: t.username,
          password: '123456',
          role: 'teacher',
          name: t.name,
          classId: t.classId,
        })),
      },
    });
  } catch (error) {
    console.error('Reset error:', error);
    return NextResponse.json(
      { success: false, error: '重置失败' },
      { status: 500 }
    );
  }
}
