import { NextRequest, NextResponse } from 'next/server';
import { studentManager } from '@/storage/database';
import { getSession } from '@/lib/session';

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const user = await getSession();
    
    if (!user) {
      return NextResponse.json(
        { success: false, error: '未登录' },
        { status: 401 }
      );
    }

    const { id } = await params;
    const body = await request.json();

    // 获取学生信息
    const student = await studentManager.getStudentById(id);
    if (!student) {
      return NextResponse.json(
        { success: false, error: '学生不存在' },
        { status: 404 }
      );
    }

    // 检查权限：校医可以修改任何学生，班主任只能修改本班学生
    if (user.role === 'teacher' && student.classId !== user.classId) {
      return NextResponse.json(
        { success: false, error: '权限不足，只能修改本班学生' },
        { status: 403 }
      );
    }

    // 如果要修改班级，需要校医权限
    if (body.classId && body.classId !== student.classId && user.role !== 'doctor') {
      return NextResponse.json(
        { success: false, error: '权限不足，只有校医可以修改班级' },
        { status: 403 }
      );
    }

    const updatedStudent = await studentManager.updateStudent(id, body);

    return NextResponse.json({ success: true, data: updatedStudent });
  } catch (error) {
    console.error('Update student error:', error);
    return NextResponse.json(
      { success: false, error: '更新学生失败' },
      { status: 500 }
    );
  }
}
