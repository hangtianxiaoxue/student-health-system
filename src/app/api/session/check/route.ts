import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/session';

export async function GET(request: NextRequest) {
  try {
    const user = await getSession(request);
    
    if (!user) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Session已过期或无效',
          needRelogin: true 
        },
        { status: 401 }
      );
    }
    
    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        username: user.username,
        role: user.role,
        name: user.name,
        phone: user.phone,
        classId: user.classId,
      }
    });
  } catch (error) {
    console.error('Check session error:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: 'Session检查失败',
        needRelogin: true 
      },
      { status: 401 }
    );
  }
}
