import { NextRequest, NextResponse } from 'next/server';
import { userManager } from '@/storage/database';
import { hashPassword } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    // 检查是否已经存在测试账号
    const existingDoctor = await userManager.getUserByUsername('test_doctor');
    const existingTeacher = await userManager.getUserByUsername('test_teacher');

    if (existingDoctor || existingTeacher) {
      return NextResponse.json({
        success: false,
        error: '测试账号已存在',
        data: {
          doctorExists: !!existingDoctor,
          teacherExists: !!existingTeacher,
        },
      });
    }

    // 创建测试校医账号
    const doctor = await userManager.createUser({
      username: 'test_doctor',
      password: await hashPassword('123456'),
      name: '测试校医',
      role: 'doctor',
      phone: '13800138888',
      isActive: true,
    });

    // 创建测试班主任账号
    const teacher = await userManager.createUser({
      username: 'test_teacher',
      password: await hashPassword('123456'),
      name: '测试班主任',
      role: 'teacher',
      phone: '13800139999',
      classId: 'class_2fa8ee4e3a6c4872', // 一年级1班
      isActive: true,
    });

    return NextResponse.json({
      success: true,
      message: '测试账号创建成功',
      data: {
        accounts: [
          {
            username: 'test_doctor',
            password: '123456',
            role: 'doctor',
            name: '测试校医',
          },
          {
            username: 'test_teacher',
            password: '123456',
            role: 'teacher',
            name: '测试班主任',
            classId: 'class_2fa8ee4e3a6c4872',
          },
        ],
      },
    });
  } catch (error) {
    console.error('Create test accounts error:', error);
    return NextResponse.json(
      { success: false, error: '创建测试账号失败：' + (error as Error).message },
      { status: 500 }
    );
  }
}
