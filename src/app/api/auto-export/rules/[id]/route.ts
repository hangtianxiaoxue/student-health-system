import { NextRequest, NextResponse } from 'next/server';
import { autoExportRuleManager } from '@/storage/database';
import { getSession, canAccessAllData } from '@/lib/session';

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSession();
    
    if (!user || !canAccessAllData(user)) {
      return NextResponse.json(
        { success: false, error: '权限不足' },
        { status: 403 }
      );
    }

    const { id: ruleId } = await params;
    if (!ruleId) {
      return NextResponse.json(
        { success: false, error: '无效的规则 ID' },
        { status: 400 }
      );
    }

    const success = await autoExportRuleManager.deleteAutoExportRule(ruleId);

    if (!success) {
      return NextResponse.json(
        { success: false, error: '规则不存在' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: '删除成功',
    });
  } catch (error) {
    console.error('Delete auto export rule error:', error);
    return NextResponse.json(
      { success: false, error: '删除规则失败' },
      { status: 500 }
    );
  }
}
