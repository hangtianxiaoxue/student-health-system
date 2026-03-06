import { NextRequest, NextResponse } from 'next/server';
import { getDb } from 'coze-coding-dev-sdk';
import { getSession } from '@/lib/session';
import { healthRecords } from '@/storage/database/shared/schema';
import { eq, and, gte } from 'drizzle-orm';

/**
 * 调试接口 - 查看健康记录数量统计
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getSession();

    if (!user || user.role !== 'doctor') {
      return NextResponse.json(
        { success: false, error: '权限不足' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const date = searchParams.get('date');

    const db = await getDb();

    if (date) {
      // 查看特定日期的记录统计
      const records = await db
        .select()
        .from(healthRecords)
        .where(eq(healthRecords.date, date));

      const byCheckType = {
        morning: records.filter(r => r.checkType === 'morning').length,
        noon: records.filter(r => r.checkType === 'noon').length,
        evening: records.filter(r => r.checkType === 'evening').length,
      };

      const byHealthStatus = {
        normal: records.filter(r => r.healthStatus === 'normal').length,
        abnormal: records.filter(r => r.healthStatus === 'abnormal').length,
        leave: records.filter(r => r.healthStatus === 'leave').length,
      };

      const byAutoFill = {
        autoFill: records.filter(r => r.isAutoFill === true).length,
        manual: records.filter(r => r.isAutoFill === false || r.isAutoFill === null).length,
      };

      return NextResponse.json({
        success: true,
        data: {
          date,
          total: records.length,
          byCheckType,
          byHealthStatus,
          byAutoFill,
          sampleRecords: records.slice(0, 5),
        },
      });
    } else {
      // 查看总体统计
      const totalRecords = await db.select().from(healthRecords);

      const recentRecords = await db
        .select()
        .from(healthRecords)
        .where(gte(healthRecords.date, '2026-03-01'))
        .orderBy(healthRecords.createdAt)
        .limit(10);

      return NextResponse.json({
        success: true,
        data: {
          total: totalRecords.length,
          recentCount: recentRecords.length,
          recentRecords,
        },
      });
    }
  } catch (error) {
    console.error('Debug health records count error:', error);
    return NextResponse.json(
      { success: false, error: '调试失败：' + (error as Error).message },
      { status: 500 }
    );
  }
}
