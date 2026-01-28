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

    const record = await healthRecordManager.updateRecord(id, body);

    return NextResponse.json({ success: true, data: record });
  } catch (error) {
    console.error('Update health record error:', error);
    return NextResponse.json(
      { success: false, error: '更新健康记录失败' },
      { status: 500 }
    );
  }
}
