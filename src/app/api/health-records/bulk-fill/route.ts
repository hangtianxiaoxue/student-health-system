import { NextRequest, NextResponse } from 'next/server';
import { healthRecordManager } from '@/storage/database';
import { getSession } from '@/lib/session';
import { studentManager, classManager } from '@/storage/database';
import { format } from 'date-fns';

/**
 * 批量填充健康记录（班级维度）
 * 适用于晨午晚检的批量填写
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
    const { 
      classId, 
      date, 
      checkType, 
      defaultHealthStatus = 'normal', 
      defaultDisposition = '正常',
      forceOverwrite = false  // 新增：是否强制覆盖所有记录（包括手动填写的）
    } = body;

    console.log(`[批量填充] 接收请求:`, { classId, date, checkType, forceOverwrite });

    if (!classId || !date || !checkType) {
      console.error(`[批量填充] 缺少参数:`, { classId, date, checkType });
      return NextResponse.json(
        { success: false, error: '缺少必要参数: classId, date, checkType' },
        { status: 400 }
      );
    }

    // 使用 format 函数确保日期格式一致，避免时区问题
    const targetDateStr = date;
    console.log(`[批量填充] 目标日期字符串:`, targetDateStr);

    // 获取班级中的所有学生
    let students;
    if (classId === 'all') {
      // 获取所有班级的所有学生
      students = await studentManager.getStudents({ limit: 100000 });
    } else {
      // 获取指定班级的学生
      students = await studentManager.getStudents({
        filters: { classId },
      });
    }

    console.log(`[批量填充] 找到 ${students.length} 个学生`);

    if (students.length === 0) {
      console.warn(`[批量填充] 班级没有学生: ${classId}`);
      return NextResponse.json(
        { success: false, error: '该班级没有学生' },
        { status: 400 }
      );
    }

    let successCount = 0;
    let updatedCount = 0;
    let skippedCount = 0;
    const skippedRecords: string[] = [];

    for (const student of students) {
      try {
        // 检查是否已存在记录
        const existingRecords = await healthRecordManager.getHealthRecords({
          filters: {
            studentId: student.id,
            checkType,
          },
        });

        // 使用 format 函数确保日期比较的一致性
        const existingRecord = existingRecords.find(r => {
          const recordDateStr = format(new Date(r.date), 'yyyy-MM-dd');
          console.log(`[批量填充] 检查记录: ${student.name}, 记录日期: ${recordDateStr}, 目标日期: ${targetDateStr}`);
          return recordDateStr === targetDateStr;
        });

        if (existingRecord) {
          console.log(`[批量填充] 找到现有记录: ${student.name}, ID: ${existingRecord.id}, isAutoFill: ${existingRecord.isAutoFill}`);
          // 关键逻辑：
          // 1. forceOverwrite=true: 强制覆盖所有记录（包括手动填写的）
          // 2. forceOverwrite=false: 只覆盖自动填充的记录（isAutoFill=true）
          //    跳过手动填写的记录（isAutoFill=false）
          if (forceOverwrite || existingRecord.isAutoFill) {
            // 更新记录
            const updated = await healthRecordManager.updateHealthRecord(existingRecord.id, {
              healthStatus: defaultHealthStatus,
              disposition: defaultDisposition,
              checkedBy: user.id,
              symptoms: defaultHealthStatus === 'normal' ? null : existingRecord.symptoms,
              isAutoFill: true,  // 标记为自动填充
            });
            updatedCount++;
            console.log(`[批量填充] 更新记录成功: ${student.name}, 更新后ID: ${updated?.id}`);
          } else {
            // 跳过手动填写的记录，不覆盖
            skippedCount++;
            skippedRecords.push(`${student.name} (ID: ${student.id})`);
            console.log(`[批量填充] 跳过手动填充记录: ${student.name}`);
          }
        } else {
          // 创建新记录，标记为自动填充
          // 使用日期字符串，避免时区问题
          const newDate = new Date(targetDateStr + 'T00:00:00');
          console.log(`[批量填充] 创建新记录: ${student.name}, 日期: ${newDate.toISOString()}, studentId: ${student.id}`);
          const created = await healthRecordManager.createHealthRecord({
            studentId: student.id,
            date: newDate,
            checkType,
            healthStatus: defaultHealthStatus,
            disposition: defaultDisposition,
            checkedBy: user.id,
            isAutoFill: true,  // 标记为自动填充
          });
          successCount++;
          console.log(`[批量填充] 创建记录成功: ${student.name}, 记录ID: ${created.id}`);
        }
      } catch (error) {
        console.error(`处理学生 ${student.name} 失败:`, error);
      }
    }

    console.log(`[批量填充] 完成 - 成功: ${successCount}, 更新: ${updatedCount}, 跳过: ${skippedCount}, 总计: ${students.length}`);

    const result = {
      success: true,
      message: `批量填充完成：创建 ${successCount} 条，更新 ${updatedCount} 条，跳过 ${skippedCount} 条`,
      successCount,
      updatedCount,
      skippedCount,
      total: students.length,
      skippedRecords: skippedRecords.length > 0 ? skippedRecords : undefined,
    };

    console.log(`[批量填充] 返回结果:`, result);

    return NextResponse.json(result);
  } catch (error) {
    console.error('Bulk fill health records error:', error);
    return NextResponse.json(
      { success: false, error: '批量填充失败：' + (error as Error).message },
      { status: 500 }
    );
  }
}
