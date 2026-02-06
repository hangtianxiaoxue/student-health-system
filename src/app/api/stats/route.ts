import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/session';
import { studentManager, healthRecordManager, autoFillRuleManager, autoExportRuleManager } from '@/storage/database';
import { getDb } from 'coze-coding-dev-sdk';

/**
 * 获取系统统计数据
 * 包含：学生数、记录数、规则数、存储占用
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getSession(request);
    
    if (!user) {
      return NextResponse.json(
        { success: false, error: '请先登录' },
        { status: 401 }
      );
    }

    console.log('Stats API - User:', user.username);

    // 获取学生数量
    const students = await studentManager.getStudents({ limit: 100000 });
    const studentCount = students.length;

    // 获取健康记录数量
    const records = await healthRecordManager.getHealthRecords({ limit: 100000 });
    const recordCount = records.length;

    // 获取自动填充规则数量
    const autoFillRules = await autoFillRuleManager.getAutoFillRules({ limit: 100000 });
    const autoFillRuleCount = autoFillRules.length;

    // 获取自动导出规则数量
    const autoExportRules = await autoExportRuleManager.getAutoExportRules({ limit: 100000 });
    const autoExportRuleCount = autoExportRules.length;

    // 计算存储占用（估算值）
    // 学生数据：每个学生约500字节
    const studentStorage = studentCount * 500;
    // 健康记录：每条记录约200字节
    const recordStorage = recordCount * 200;
    // 规则数据：每条规则约100字节
    const ruleStorage = (autoFillRuleCount + autoExportRuleCount) * 100;

    const totalStorageBytes = studentStorage + recordStorage + ruleStorage;

    // 转换为人类可读格式
    const formatStorageSize = (bytes: number): string => {
      if (bytes < 1024) return bytes + ' B';
      if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
      if (bytes < 1024 * 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
      return (bytes / (1024 * 1024 * 1024)).toFixed(2) + ' GB';
    };

    const storageSize = formatStorageSize(totalStorageBytes);

    const response = {
      success: true,
      data: {
        studentCount,
        recordCount,
        ruleCount: autoFillRuleCount + autoExportRuleCount,
        autoFillRuleCount,
        autoExportRuleCount,
        storageSize,
        storageBytes: totalStorageBytes,
      },
    };

    console.log('Stats API - Data loaded:', response.data);
    return NextResponse.json(response);

  } catch (error) {
    console.error('Stats API - Error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : '获取统计数据失败',
      },
      { status: 500 }
    );
  }
}
