import { NextResponse } from 'next/server';
import { userManager } from '@/storage/database';
import { hashPassword } from '@/lib/auth';

export async function POST() {
  try {
    // 创建默认校医账号
    const doctorPassword = await hashPassword('admin123');
    const doctorExists = await userManager.getUserByUsername('admin');
    
    if (!doctorExists) {
      await userManager.createUser({
        username: 'admin',
        password: doctorPassword,
        role: 'doctor',
        name: '校医管理员',
        phone: '13800000000',
        isActive: true,
      });
    }

    // 创建测试班主任账号
    const teacherData = [
      {
        username: 'zhanglaoshi',
        password: await hashPassword('123456'), // 假设手机号后六位
        role: 'teacher' as const,
        name: '张老师',
        phone: '13800001234',
        classId: 'class_1_1',
        isActive: true,
      },
      {
        username: 'lilaoshi',
        password: await hashPassword('567890'), // 假设手机号后六位
        role: 'teacher' as const,
        name: '李老师',
        phone: '13900005678',
        classId: 'class_1_2',
        isActive: true,
      },
    ];

    for (const teacher of teacherData) {
      const exists = await userManager.getUserByUsername(teacher.username);
      if (!exists) {
        await userManager.createUser(teacher);
      }
    }

    return NextResponse.json({
      success: true,
      message: '初始化成功',
      data: {
        doctor: {
          username: 'admin',
          password: 'admin123',
          role: 'doctor',
          name: '校医管理员',
        },
        teachers: teacherData.map((t) => ({
          username: t.username,
          password: '123456', // 示例密码
          role: 'teacher',
          name: t.name,
          classId: t.classId,
        })),
      },
    });
  } catch (error) {
    console.error('Initialize error:', error);
    return NextResponse.json(
      { success: false, error: '初始化失败' },
      { status: 500 }
    );
  }
}
