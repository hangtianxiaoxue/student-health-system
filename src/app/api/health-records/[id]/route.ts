import { NextRequest, NextResponse } from 'next/server';
import { healthRecordManager } from '@/storage/database';
import { getSession } from '@/lib/session';

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSession();

    if (!user) {
      return NextResponse.json(
        { success: false, error: '未登录' },
        { status: 401 }
      );
    }

    const { id } = await params;
    const body = await request.json();

    // 获取现有记录
    const existingRecord = await healthRecordManager.getHealthRecordById(id);
    if (!existingRecord) {
      return NextResponse.json(
        { success: false, error: '记录不存在' },
        { status: 404 }
      );
    }

    // 验证记录日期是否在1个月内
    const recordDate = new Date(existingRecord.date);
    const now = new Date();
    const oneMonthAgo = new Date();
    oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);

    if (recordDate < oneMonthAgo) {
      return NextResponse.json(
        { success: false, error: '只能修改1个月以内的检测记录' },
        { status: 403 }
      );
    }

    const record = await healthRecordManager.updateHealthRecord(id, body);

    return NextResponse.json({ success: true, data: record });
  } catch (error) {
    console.error('Update health record error:', error);
    return NextResponse.json(
      { success: false, error: '更新健康记录失败' },
      { status: 500 }
    );
  }
}
