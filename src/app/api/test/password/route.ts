import { NextResponse } from 'next/server';
import { userManager } from '@/storage/database';
import { verifyPassword } from '@/lib/auth';

export async function POST(request: Request) {
  try {
    const { username, password } = await request.json();
    
    const user = await userManager.getUserByUsername(username);
    
    if (!user) {
      return NextResponse.json({
        success: false,
        message: '用户不存在',
      });
    }
    
    const isValid = await verifyPassword(password, user.password);
    
    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        username: user.username,
        role: user.role,
        name: user.name,
        isActive: user.isActive,
      },
      passwordMatch: isValid,
      passwordLength: user.password.length,
    });
  } catch (error) {
    console.error('Test password error:', error);
    return NextResponse.json(
      { success: false, error: error?.toString() },
      { status: 500 }
    );
  }
}
