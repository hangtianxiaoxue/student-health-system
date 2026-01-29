import { NextRequest, NextResponse } from 'next/server';
import { studentManager, classManager, healthRecordManager, userManager } from '@/storage/database';
import { getSession } from '@/lib/session';

export async function GET(request: NextRequest) {
  try {
    const user = await getSession(request);
    
    if (!user) {
      return NextResponse.json(
        { success: false, error: '请先登录' },
        { status: 401 }
      );
    }

    const isDoctor = user.role === 'doctor';

    // 获取所有学生
    const allStudents = await studentManager.getStudents({ limit: 10000 });
    
    // 获取所有班级
    const allClasses = await classManager.getAllClasses();
    
    // 获取所有班主任用户
    const allTeachers = await userManager.getUsers();
    const teachers = allTeachers.filter(u => u.role === 'teacher');

    // 获取今日的健康记录
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const allHealthRecords = await healthRecordManager.getHealthRecords({
      filters: {
        dateRange: {
          start: today,
          end: new Date(today.getTime() + 24 * 60 * 60 * 1000),
        },
      },
    });

    // 计算今日异常数
    const todayAbnormal = allHealthRecords.filter(r => r.healthStatus === 'abnormal').length;
    
    // 计算完成率
    const totalExpectedChecks = allStudents.length * 3; // 每个学生每天3次检查（晨、午、晚）
    const completedChecks = allHealthRecords.filter(r => r.isChecked).length;
    const completionRate = totalExpectedChecks > 0 
      ? Math.round((completedChecks / totalExpectedChecks) * 100) 
      : 0;

    // 计算各班班主任信息
    const teacherStats = teachers.map(teacher => {
      const classData = allClasses.find(c => c.id === teacher.classId);
      const className = classData?.name || '未分配';
      
      // 获取该班的学生
      const classStudents = allStudents.filter(s => s.classId === teacher.classId);
      
      // 获取该班今日异常数
      const classStudentIds = classStudents.map(s => s.id);
      const classAbnormalRecords = allHealthRecords.filter(r => 
        classStudentIds.includes(r.studentId) && r.healthStatus === 'abnormal'
      );
      const todayAbnormal = classAbnormalRecords.length;

      // 计算该班完成率
      const classExpectedChecks = classStudents.length * 3;
      const classCompletedChecks = allHealthRecords.filter(r => 
        classStudentIds.includes(r.studentId) && r.isChecked
      ).length;
      const completionRate = classExpectedChecks > 0 
        ? Math.round((classCompletedChecks / classExpectedChecks) * 100) 
        : 0;

      return {
        id: teacher.id,
        name: teacher.name,
        classId: teacher.classId,
        className,
        phone: teacher.phone || '未填写',
        studentCount: classStudents.length,
        todayAbnormal,
        completionRate,
      };
    });

    return NextResponse.json({
      success: true,
      data: {
        stats: {
          totalStudents: allStudents.length,
          todayAbnormal,
          completionRate,
          totalClasses: allClasses.length,
          totalTeachers: teachers.length,
        },
        teachers: teacherStats,
      },
    });
  } catch (error) {
    console.error('Get overview error:', error);
    return NextResponse.json(
      { success: false, error: '获取概览数据失败' },
      { status: 500 }
    );
  }
}
