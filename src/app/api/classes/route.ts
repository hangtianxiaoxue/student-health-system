import { NextResponse } from 'next/server';
import { classManager } from '@/storage/database';

export async function GET() {
  try {
    const classes = await classManager.getClasses();
    console.log('Classes API - Total classes:', classes.length);
    console.log('Classes API - Classes:', classes.map(c => ({ id: c.id, name: c.name })));
    return NextResponse.json({ success: true, data: classes });
  } catch (error) {
    console.error('Get classes error:', error);
    return NextResponse.json(
      { success: false, error: '获取班级列表失败' },
      { status: 500 }
    );
  }
}
