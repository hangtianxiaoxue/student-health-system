import { NextRequest, NextResponse } from 'next/server';
import { studentManager } from '@/storage/database';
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
      if (!canAccessClass(user, classId)) {
        return NextResponse.json(
          { success: false, error: '权限不足' },
          { status: 403 }
        );
      }
      students = students.filter(s => s.classId === classId);
    } else if (!canAccessAllData(user)) {
      // 班主任只能查看本班学生
      students = students.filter(s => s.classId === user.classId);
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

export async function DELETE(request: NextRequest) {
  try {
    const user = await getSession();
    
    if (!user || !canAccessAllData(user)) {
      return NextResponse.json(
        { success: false, error: '权限不足' },
        { status: 403 }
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
