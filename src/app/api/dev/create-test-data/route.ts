import { NextRequest, NextResponse } from 'next/server';
import { studentManager, classManager, userManager } from '@/storage/database';
import { hashPassword } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    // 获取所有班级
    const allClasses = await classManager.getAllClasses();

    // 为每个班级创建测试数据
    const testData = [];

    for (const cls of allClasses) {
      // 创建2-3个测试学生
      for (let i = 1; i <= 3; i++) {
        const student = await studentManager.createStudent({
          name: `测试学生${i}(${cls.name})`,
          gender: i % 2 === 0 ? '女' : '男',
          guardianName: `测试监护人${i}`,
          guardianPhone1: '13800138000',
          guardianPhone2: '13800138001',
          address: '测试地址',
          classId: cls.name,
          headTeacherName: '测试班主任',
          headTeacherPhone: '13800138888',
        });

        testData.push(student);
      }
    }

    // 创建一个测试班主任
    const testTeacher = await userManager.createUser({
      username: 'test_teacher',
      password: await hashPassword('123456'),
      name: '测试班主任',
      role: 'teacher',
      phone: '13800139999',
      classId: allClasses[0].id,
      isActive: true,
    });

    return NextResponse.json({
      success: true,
      message: `创建了 ${testData.length} 个测试学生和 1 个测试班主任`,
      data: {
        students: testData.length,
        teacher: 1,
      },
    });
  } catch (error) {
    console.error('Create test data error:', error);
    return NextResponse.json(
      { success: false, error: '创建测试数据失败：' + (error as Error).message },
      { status: 500 }
    );
  }
}
