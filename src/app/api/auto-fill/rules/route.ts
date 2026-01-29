import { NextRequest, NextResponse } from 'next/server';
import { autoFillRuleManager } from '@/storage/database';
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
    
    // 将 Date 对象转换为字符串数组
    const dates = body.dates ? body.dates.map((d: Date) => d.toISOString()) : [];
    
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
