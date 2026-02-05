import { NextRequest, NextResponse } from 'next/server';
import { studentManager, classManager } from '@/storage/database';
import { getSession, canAccessAllData, canAccessClass } from '@/lib/session';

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
    const classId = searchParams.get('classId');
    const name = searchParams.get('name');

    let students = await studentManager.getStudents({ limit: 10000 });

    if (classId && classId !== 'all') {
      // 校医可以查看所有班级，班主任可以查看所有班级（只读）
      if (user.role === 'doctor' || user.role === 'teacher') {
        students = students.filter(s => s.classId === classId);
      } else {
        return NextResponse.json(
          { success: false, error: '权限不足' },
          { status: 403 }
        );
      }
    } else if (user.role === 'teacher') {
      // 班主任默认查看本班学生
      // 需要先通过班级ID获取班级名称，然后用班级名称匹配学生
      if (user.classId) {
        const classData = await classManager.getClassById(user.classId);
        if (classData) {
          students = students.filter(s => s.classId === classData.name);
        } else {
          // 如果找不到班级，返回空列表
          students = [];
        }
      }
    }

    if (name) {
      students = students.filter(s => s.name.includes(name));
    }

    return NextResponse.json({ success: true, data: students });
  } catch (error) {
    console.error('Get students error:', error);
    return NextResponse.json(
      { success: false, error: '获取学生列表失败' },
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

    const body = await request.json();
    
    // 检查权限：校医可以创建任何班级的学生，班主任只能创建本班学生
    if (user.role === 'teacher' && body.classId !== user.classId) {
      return NextResponse.json(
        { success: false, error: '权限不足，只能创建本班学生' },
        { status: 403 }
      );
    }

    const student = await studentManager.createStudent(body);

    return NextResponse.json({ success: true, data: student });
  } catch (error) {
    console.error('Create student error:', error);
    return NextResponse.json(
      { success: false, error: '创建学生失败' },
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
        { success: false, error: '缺少学生ID' },
        { status: 400 }
      );
    }

    // 获取学生信息
    const student = await studentManager.getStudentById(id);
    if (!student) {
      return NextResponse.json(
        { success: false, error: '学生不存在' },
        { status: 404 }
      );
    }

    // 检查权限：校医可以删除所有学生，班主任只能删除本班学生
    if (user.role === 'teacher' && student.classId !== user.classId) {
      return NextResponse.json(
        { success: false, error: '权限不足，只能删除本班学生' },
        { status: 403 }
      );
    }

    await studentManager.deleteStudent(id);

    return NextResponse.json({ success: true, message: '删除成功' });
  } catch (error) {
    console.error('Delete student error:', error);
    return NextResponse.json(
      { success: false, error: '删除学生失败' },
      { status: 500 }
    );
  }
}
