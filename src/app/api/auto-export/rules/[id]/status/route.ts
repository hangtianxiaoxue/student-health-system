import { NextRequest, NextResponse } from 'next/server';
import { autoExportRuleManager } from '@/storage/database';
import { getSession, canAccessAllData } from '@/lib/session';

export async function PATCH(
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

    const body = await request.json();
    const { enabled } = body;

    if (typeof enabled !== 'boolean') {
      return NextResponse.json(
        { success: false, error: '无效的启用状态' },
        { status: 400 }
      );
    }

    const rule = enabled 
      ? await autoExportRuleManager.activateRule(ruleId)
      : await autoExportRuleManager.deactivateRule(ruleId);

    if (!rule) {
      return NextResponse.json(
        { success: false, error: '规则不存在' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: rule,
    });
  } catch (error) {
    console.error('Update auto export rule status error:', error);
    return NextResponse.json(
      { success: false, error: '更新规则状态失败' },
      { status: 500 }
    );
  }
}
