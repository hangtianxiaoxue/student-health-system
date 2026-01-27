import { NextRequest, NextResponse } from 'next/server';
import { autoFillRuleManager } from '@/storage/database';
import { getSession, canAccessAllData } from '@/lib/session';

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const user = await getSession();
    
    if (!user || !canAccessAllData(user)) {
      return NextResponse.json(
        { success: false, error: '权限不足' },
        { status: 403 }
      );
    }

    const { id } = await params;
    const success = await autoFillRuleManager.deleteAutoFillRule(id);

    if (success) {
      return NextResponse.json({ success: true });
    } else {
      return NextResponse.json(
        { success: false, error: '规则不存在' },
        { status: 404 }
      );
    }
  } catch (error) {
    console.error('Delete auto fill rule error:', error);
    return NextResponse.json(
      { success: false, error: '删除规则失败' },
      { status: 500 }
    );
  }
}
