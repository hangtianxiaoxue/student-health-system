import { NextRequest, NextResponse } from 'next/server';
import { classManager } from '@/storage/database';
import { getSession } from '@/lib/session';

/**
 * 班级管理API
 * 权限控制：
 * - 校医：可以查看、创建、修改、删除所有班级
 * - 班主任：只能查看本班班级，不能创建、修改、删除班级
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

    let classes = await classManager.getClasses({ limit: 10000 });

    // 权限控制
    if (user.role === 'teacher') {
      // 班主任只能看到本班
      if (user.classId) {
        classes = classes.filter(c => c.id === user.classId);
      } else {
        // 班主任没有分配班级，返回空列表
        classes = [];
      }
    }

    return NextResponse.json({ success: true, data: classes });
  } catch (error) {
    console.error('Get classes error:', error);
    return NextResponse.json(
      { success: false, error: '获取班级列表失败' },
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

    // 只有校医可以创建班级
    if (user.role !== 'doctor') {
      return NextResponse.json(
        { success: false, error: '权限不足，只有校医可以创建班级' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { id, name, grade } = body;

    if (!id || !name) {
      return NextResponse.json(
        { success: false, error: '缺少必要字段：id, name' },
        { status: 400 }
      );
    }

    // 检查班级ID是否已存在
    const existingClass = await classManager.getClassById(id);
    if (existingClass) {
      return NextResponse.json(
        { success: false, error: '班级ID已存在' },
        { status: 400 }
      );
    }

    const newClass = await classManager.createClass({
      id,
      name,
      grade: grade || null,
    });

    return NextResponse.json({ success: true, data: newClass });
  } catch (error) {
    console.error('Create class error:', error);
    return NextResponse.json(
      { success: false, error: '创建班级失败' },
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

    // 只有校医可以修改班级
    if (user.role !== 'doctor') {
      return NextResponse.json(
        { success: false, error: '权限不足，只有校医可以修改班级' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { id, ...updateData } = body;

    if (!id) {
      return NextResponse.json(
        { success: false, error: '缺少班级ID' },
        { status: 400 }
      );
    }

    const updatedClass = await classManager.updateClass(id, updateData);

    if (!updatedClass) {
      return NextResponse.json(
        { success: false, error: '班级不存在或更新失败' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: updatedClass });
  } catch (error) {
    console.error('Update class error:', error);
    return NextResponse.json(
      { success: false, error: '更新班级失败' },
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
        { success: false, error: '缺少班级ID' },
        { status: 400 }
      );
    }

    // 只有校医可以删除班级
    if (user.role !== 'doctor') {
      return NextResponse.json(
        { success: false, error: '权限不足，只有校医可以删除班级' },
        { status: 403 }
      );
    }

    // 检查班级是否存在
    const existingClass = await classManager.getClassById(id);
    if (!existingClass) {
      return NextResponse.json(
        { success: false, error: '班级不存在' },
        { status: 404 }
      );
    }

    // 检查班级是否有学生（可选：不允许删除有学生的班级）
    const { studentManager } = await import('@/storage/database');
    const students = await studentManager.getStudentsByClass(id);
    if (students.length > 0) {
      return NextResponse.json(
        { success: false, error: '该班级还有学生，无法删除' },
        { status: 400 }
      );
    }

    const deleted = await classManager.deleteClass(id);

    if (!deleted) {
      return NextResponse.json(
        { success: false, error: '删除班级失败' },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true, message: '删除成功' });
  } catch (error) {
    console.error('Delete class error:', error);
    return NextResponse.json(
      { success: false, error: '删除班级失败' },
      { status: 500 }
    );
  }
}
