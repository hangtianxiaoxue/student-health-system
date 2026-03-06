import { NextRequest, NextResponse } from 'next/server';
import { healthRecordManager } from '@/storage/database';
import { getSession } from '@/lib/session';

/**
 * 批量填充健康记录 - 自动填充逻辑
 * 规则：只覆盖自动填充的记录，不覆盖手动填写的记录
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getSession();
    
    if (!user || user.role !== 'doctor') {
      return NextResponse.json(
        { success: false, error: '权限不足' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { records, forceOverwrite = false } = body;  // 新增：forceOverwrite参数

    if (!records || !Array.isArray(records) || records.length === 0) {
      return NextResponse.json(
        { success: false, error: '请提供记录列表' },
        { status: 400 }
      );
    }

    let successCount = 0;
    let updatedCount = 0;
    let skippedCount = 0;
    let errors: string[] = [];

    for (const recordData of records) {
      const { studentId, date, checkType, healthStatus, symptoms, disposition } = recordData;

      if (!studentId || !date || !checkType || !healthStatus) {
        errors.push(`记录缺少必要字段: studentId, date, checkType, healthStatus`);
        continue;
      }

      try {
        // 检查是否已存在记录
        const existingRecords = await healthRecordManager.getHealthRecords({
          filters: {
            studentId,
            checkType,
          },
        });

        const targetDate = new Date(date);
        const targetDateStr = targetDate.toISOString().split('T')[0];

        const existingRecord = existingRecords.find(r => {
          const recordDate = new Date(r.date).toISOString().split('T')[0];
          return recordDate === targetDateStr;
        });

        if (existingRecord) {
          // 关键逻辑：
          // 1. forceOverwrite=true: 强制覆盖所有记录（包括手动填写的）
          // 2. forceOverwrite=false: 只覆盖自动填充的记录（isAutoFill=true）
          //    跳过手动填写的记录（isAutoFill=false）
          if (forceOverwrite || existingRecord.isAutoFill) {
            // 更新记录
            await healthRecordManager.updateHealthRecord(existingRecord.id, {
              healthStatus,
              disposition: disposition || '正常',
              symptoms,
              checkedBy: user.id,
              isAutoFill: true,  // 标记为自动填充
            });
            updatedCount++;
          } else {
            // 跳过手动填写的记录，不覆盖
            skippedCount++;
            console.log(`跳过手动填写的记录: 学生ID ${studentId}, 日期 ${targetDateStr}, 类型 ${checkType}`);
          }
        } else {
          // 创建新记录，标记为自动填充
          await healthRecordManager.createHealthRecord({
            studentId,
            date: targetDate,
            checkType,
            healthStatus,
            disposition: disposition || '正常',
            symptoms,
            checkedBy: user.id,
            isAutoFill: true,  // 标记为自动填充
          });
          successCount++;
        }
      } catch (error) {
        errors.push(`学生ID ${studentId} 处理失败: ${(error as Error).message}`);
      }
    }

    return NextResponse.json({
      success: true,
      message: `处理完成：成功 ${successCount} 条，更新 ${updatedCount} 条，跳过 ${skippedCount} 条`,
      successCount,
      updatedCount,
      skippedCount,
      total: records.length,
      errors: errors.length > 0 ? errors : undefined,
    });
  } catch (error) {
    console.error('Auto fill health records error:', error);
    return NextResponse.json(
      { success: false, error: '自动填充失败：' + (error as Error).message },
      { status: 500 }
    );
  }
}
