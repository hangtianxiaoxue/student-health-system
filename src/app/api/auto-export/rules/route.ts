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

    const rules = await autoExportRuleManager.getAutoExportRules();
    return NextResponse.json({
      success: true,
      data: rules.map((rule: any) => ({
        id: rule.id,
        ruleName: rule.name,
        year: rule.year,
        classIds: rule.classIds || [],
        exportType: rule.frequency, // frequency 映射为 exportType
        exportFormat: rule.exportFormat || rule.format,
        enabled: rule.status === 'active',
        createdAt: rule.createdAt,
      })),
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

    const rule = await autoExportRuleManager.createAutoExportRule({
      name: ruleName,
      exportType: 'health_records', // 固定导出健康记录
      format: exportFormat === 'pdf' ? 'pdf' : 'excel',
      frequency: exportType || 'daily', // exportType 映射为 frequency
      exportTime: null, // 暂不需要具体时间
      dateRange: null,
      year,
      classIds: classIds || [],
      status: enabled !== false ? 'active' : 'inactive',
      createdBy: user.username,
    });

    return NextResponse.json({
      success: true,
      data: {
        id: rule.id,
        ruleName: rule.name,
        year: rule.year,
        classIds: rule.classIds || [],
        exportType: rule.frequency,
        exportFormat: rule.exportFormat || rule.format,
        enabled: rule.status === 'active',
        createdAt: rule.createdAt,
      },
    });
  } catch (error) {
    console.error('Create auto export rule error:', error);
    return NextResponse.json(
      { success: false, error: '创建规则失败' },
      { status: 500 }
    );
  }
}
