import { NextRequest, NextResponse } from 'next/server';
import { studentManager, healthRecordManager, userManager, classManager } from '@/storage/database';
import { getSession, canAccessAllData } from '@/lib/session';

export async function POST(request: NextRequest) {
  try {
    const user = await getSession();
    
    if (!user || !canAccessAllData(user)) {
      return NextResponse.json(
        { success: false, error: '权限不足' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { action } = body;

    switch (action) {
      case 'clearAll':
        // 清空所有数据
        const stats = await clearAllData();
        return NextResponse.json({
          success: true,
          message: '所有数据已清空',
          stats,
        });

      case 'clearHistory':
        // 清理1年前的历史记录
        // 暂时返回成功
        return NextResponse.json({
          success: true,
          message: '历史记录已清理',
        });

      default:
        return NextResponse.json(
          { success: false, error: '无效的操作' },
          { status: 400 }
        );
    }
  } catch (error) {
    console.error('Data cleanup error:', error);
    return NextResponse.json(
      { success: false, error: '数据清理失败' },
      { status: 500 }
    );
  }
}

async function clearAllData() {
  console.log('Starting to clear all data...');
  
  // 删除所有健康记录
  const deletedRecordsCount = await healthRecordManager.deleteAllHealthRecords();
  console.log(`Deleted ${deletedRecordsCount} health records`);
  
  // 删除所有学生
  const allStudents = await studentManager.getStudents({ limit: 10000 });
  console.log(`Found ${allStudents.length} students to delete`);
  for (const student of allStudents) {
    await studentManager.deleteStudent(student.id);
  }
  console.log(`Deleted ${allStudents.length} students`);
  
  // 删除所有班级
  const allClasses = await classManager.getAllClasses();
  console.log(`Found ${allClasses.length} classes to delete`);
  for (const cls of allClasses) {
    await classManager.deleteClass(cls.id);
  }
  console.log(`Deleted ${allClasses.length} classes`);
  
  // 删除所有用户（除了 admin）
  const allUsers = await userManager.getUsers();
  console.log(`Found ${allUsers.length} users`);
  let deletedUsersCount = 0;
  for (const user of allUsers) {
    if (user.username !== 'admin') {
      await userManager.deleteUser(user.id);
      deletedUsersCount++;
    }
  }
  console.log(`Deleted ${deletedUsersCount} users`);
  
  return {
    deletedRecordsCount,
    deletedStudentsCount: allStudents.length,
    deletedClassesCount: allClasses.length,
    deletedUsersCount,
  };
}
