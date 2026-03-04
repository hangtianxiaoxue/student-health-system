import { NextRequest, NextResponse } from 'next/server';
import { autoFillRuleManager, studentManager } from '@/storage/database';
import { getSession, canAccessAllData } from '@/lib/session';

export async function GET() {
  try {
    const user = await getSession();
    
    if (!user || !canAccessAllData(user)) {
      return NextResponse.json(
        { success: false, error: '权限不足' },
        { status: 403 }
      );
    }

    const rules = await autoFillRuleManager.getAutoFillRules();
    
    return NextResponse.json({
      success: true,
      data: rules.map(r => ({
        ...r,
        dates: (r.dates as string[]).map(d => new Date(d)),
      })),
    });
  } catch (error) {
    console.error('Get auto fill rules error:', error);
    return NextResponse.json(
      { success: false, error: '获取规则失败' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getSession();
    
    if (!user || !canAccessAllData(user)) {
      return NextResponse.json(
        { success: false, error: '权限不足' },
        { status: 403 }
      );
    }

    const body = await request.json();
    
    // 验证选择的班级是否有学生
    if (body.classIds && body.classIds.length > 0) {
      const totalStudents = await studentManager.getStudentsByClasses(body.classIds);
      if (totalStudents.length === 0) {
        return NextResponse.json(
          { success: false, error: '所选班级没有学生，请先导入学生数据' },
          { status: 400 }
        );
      }
    }
    
    // 处理 dates 字段：可能是 Date 对象数组或字符串数组
    const dates = body.dates ? body.dates.map((d: Date | string) => {
      if (typeof d === 'string') {
        // 如果是字符串，确保是 ISO 格式
        return d;
      } else if (d instanceof Date) {
        // 如果是 Date 对象，转换为 ISO 字符串
        return d.toISOString();
      } else {
        // 其他情况，尝试转换为字符串
        return String(d);
      }
    }) : [];
    
    const rule = await autoFillRuleManager.createAutoFillRule({
      name: body.name,
      year: body.year,
      classIds: body.classIds,
      morningTime: body.morningTime,
      noonTime: body.noonTime,
      eveningTime: body.eveningTime,
      dates,
      status: body.status,
      createdBy: user.id,
    });

    return NextResponse.json({
      success: true,
      data: rule,
    });
  } catch (error) {
    console.error('Create auto fill rule error:', error);
    return NextResponse.json(
      { success: false, error: '创建规则失败：' + (error as Error).message },
      { status: 500 }
    );
  }
}
