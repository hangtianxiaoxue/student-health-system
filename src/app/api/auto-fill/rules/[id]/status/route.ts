import { NextRequest, NextResponse } from 'next/server';
import { autoFillRuleManager } from '@/storage/database';
import { getSession, canAccessAllData } from '@/lib/session';

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const user = await getSession();
    
    if (!user || !canAccessAllData(user)) {
      return NextResponse.json(
        { success: false, error: '权限不足' },
        { status: 403 }
      );
    }

    const { id } = await params;
    const body = await request.json();
    
    const updatedRule = await autoFillRuleManager.updateAutoFillRule(id, body);

    if (updatedRule) {
      return NextResponse.json({
        success: true,
        rule: updatedRule,
      });
    } else {
      return NextResponse.json(
        { success: false, error: '规则不存在' },
        { status: 404 }
      );
    }
  } catch (error) {
    console.error('Update auto fill rule error:', error);
    return NextResponse.json(
      { success: false, error: '更新规则失败' },
      { status: 500 }
    );
  }
}
