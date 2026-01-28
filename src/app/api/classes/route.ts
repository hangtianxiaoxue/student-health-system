import { NextResponse } from 'next/server';
import { classManager } from '@/storage/database';

export async function GET() {
  try {
    const classes = await classManager.getClasses();
    return NextResponse.json({ success: true, data: classes });
  } catch (error) {
    console.error('Get classes error:', error);
    return NextResponse.json(
      { success: false, error: '获取班级列表失败' },
      { status: 500 }
    );
  }
}
