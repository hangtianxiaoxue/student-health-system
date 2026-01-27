import { NextRequest, NextResponse } from 'next/server';
import { autoExportRuleManager } from '@/storage/database';
import { getSession, canAccessAllData } from '@/lib/session';

export async function GET(request: NextRequest) {
  try {
    const user = await getSession();
    
    if (!user || !canAccessAllData(user)) {
      return NextResponse.json(
        { success: false, error: '权限不足' },
        { status: 403 }
      );
    }

    const rules = await autoExportRuleManager.getRules();
    return NextResponse.json({
      success: true,
      data: rules,
    });
  } catch (error) {
    console.error('Get auto export rules error:', error);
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
    const { ruleName, year, classIds, exportType, exportFormat, enabled } = body;

    if (!ruleName || !year) {
      return NextResponse.json(
        { success: false, error: '必填字段缺失' },
        { status: 400 }
      );
    }

    const rule = await autoExportRuleManager.createRule({
      ruleName,
      year,
      classIds: classIds || [],
      exportType: exportType || 'daily',
      exportFormat: exportFormat || 'xlsx',
      enabled: enabled ?? true,
      createdBy: user.username,
    });

    return NextResponse.json({
      success: true,
      data: rule,
    });
  } catch (error) {
    console.error('Create auto export rule error:', error);
    return NextResponse.json(
      { success: false, error: '创建规则失败' },
      { status: 500 }
    );
  }
}
