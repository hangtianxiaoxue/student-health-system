import { NextRequest, NextResponse } from 'next/server';
import { userManager, studentManager, classManager } from '@/storage/database';
import { hashPassword } from '@/lib/auth';
import { getSession } from '@/lib/session';
import { v4 as uuidv4 } from 'uuid';

export async function POST(request: NextRequest) {
  try {
    const user = await getSession();
    
    if (!user) {
      return NextResponse.json(
        { success: false, error: '未登录' },
        { status: 401 }
      );
    }

    // 只有校医可以批量创建班主任
    if (user.role !== 'doctor') {
      return NextResponse.json(
        { success: false, error: '权限不足，只有校医可以创建班主任账号' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { teachers } = body;

    if (!Array.isArray(teachers) || teachers.length === 0) {
      return NextResponse.json(
        { success: false, error: '请提供班主任信息数组' },
        { status: 400 }
      );
    }

    const results = [];
    const errors = [];

    for (let i = 0; i < teachers.length; i++) {
      const teacherData = teachers[i];
      const { name, phone, className } = teacherData;

      if (!name || !phone) {
        errors.push(`第 ${i + 1} 行：缺少姓名或电话`);
        continue;
      }

      // 查找班级
      const classData = await classManager.getClassByName(className);
      if (!classData) {
        errors.push(`第 ${i + 1} 行：班级 "${className}" 不存在`);
        continue;
      }

      // 检查用户是否已存在
      const existingUser = await userManager.getUserByUsername(name);
      if (existingUser) {
        errors.push(`第 ${i + 1} 行：班主任 "${name}" 已存在`);
        continue;
      }

      // 创建用户
      try {
        // 密码为手机号后六位
        const password = phone.slice(-6);
        const user = await userManager.createUser({
          id: uuidv4(),
          username: name,
          password, // userManager.createUser 会自动哈希密码
          role: 'teacher',
          name,
          phone,
          classId: classData.id,
          isActive: true,
        });

        results.push({
          index: i + 1,
          name,
          phone,
          className,
          password,
          userId: user.id,
        });
      } catch (error) {
        errors.push(`第 ${i + 1} 行：创建失败 - ${(error as Error).message}`);
      }
    }

    return NextResponse.json({
      success: true,
      created: results.length,
      failed: errors.length,
      results,
      errors,
    });
  } catch (error) {
    console.error('Batch create teachers error:', error);
    return NextResponse.json(
      { success: false, error: '批量创建班主任失败' },
      { status: 500 }
    );
  }
}
