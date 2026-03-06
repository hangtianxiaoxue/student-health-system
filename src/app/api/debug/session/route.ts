import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/session';

/**
 * 调试接口 - 检查当前会话和用户信息
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getSession();

    if (!user) {
      return NextResponse.json({
        success: false,
        error: '未登录',
        user: null,
      });
    }

    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        username: user.username,
        role: user.role,
        name: user.name,
        classId: user.classId,
        // 不返回敏感信息
      },
      sessionInfo: {
        hasSession: !!user,
        roleMatches: user.role === 'doctor',
        expectedRole: 'doctor',
      },
    });
  } catch (error) {
    console.error('Debug session error:', error);
    return NextResponse.json(
      {
        success: false,
        error: '调试失败：' + (error as Error).message,
        user: null,
      },
      { status: 500 }
    );
  }
}
