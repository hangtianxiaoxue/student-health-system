import { NextRequest, NextResponse } from 'next/server';
import { studentManager, healthRecordManager, classManager } from '@/storage/database';
import { getSession, canAccessAllData } from '@/lib/session';
import { format } from 'date-fns';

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
    const today = format(new Date(), 'yyyy-MM-dd');

    // 获取统计数据
    let stats, teachers;

    if (isDoctor) {
      // 校医：全校统计
      const allStudents = await studentManager.getStudents({ limit: 10000 });
      const allClasses = await classManager.getAllClasses();
      const allRecords = await healthRecordManager.getHealthRecords({ limit: 10000 });

      // 今日记录
      const todayRecords = allRecords.filter(r => {
        const recordDate = format(new Date(r.date), 'yyyy-MM-dd');
        return recordDate === today;
      });

      // 今日异常记录
      const todayAbnormal = todayRecords.filter(r => r.healthStatus === 'abnormal');
      const todayLeave = todayRecords.filter(r => r.healthStatus === 'leave');

      // 检查完成率
      const completionRate = allStudents.length > 0 
        ? Math.round((todayRecords.length / (allStudents.length * 3)) * 100)
        : 0;

      stats = {
        totalStudents: allStudents.length,
        todayAbnormal: todayAbnormal.length,
        todayLeave: todayLeave.length,
        completionRate: Math.min(completionRate, 100),
        totalClasses: allClasses.length,
        totalTeachers: 0, // 从用户表统计
      };

      // 获取所有班主任统计
      // 按班级名称分组统计
      const classStats = new Map<string, {
        className: string;
        studentIds: Set<string>;
        teacherName: string;
        teacherPhone: string;
      }>();

      allClasses.forEach(cls => {
        const classStudents = allStudents.filter(s => s.classId === cls.name);
        
        if (classStudents.length > 0) {
          // 从学生表中获取班主任信息（所有学生的班主任信息应该一致）
          const firstStudent = classStudents[0];
          classStats.set(cls.name, {
            className: cls.name,
            studentIds: new Set(classStudents.map(s => s.id)),
            teacherName: firstStudent.headTeacherName,
            teacherPhone: firstStudent.headTeacherPhone,
          });
        }
      });

      teachers = Array.from(classStats.values()).map((stat, index) => {
        const studentIds = stat.studentIds;
        
        // 过滤今日记录 - 使用studentId直接匹配
        const classRecords = todayRecords.filter(r => studentIds.has(r.studentId));
        
        const classAbnormal = classRecords.filter(r => r.healthStatus === 'abnormal');
        const classLeave = classRecords.filter(r => r.healthStatus === 'leave');
        
        return {
          id: `class_${index}`,
          name: stat.teacherName, // 班主任姓名，来自学生表
          phone: stat.teacherPhone, // 班主任电话，来自学生表
          className: stat.className, // 班级名称
          studentCount: studentIds.size, // 学生人数
          todayAbnormal: classAbnormal.length, // 今日异常人数，来自健康记录
          todayLeave: classLeave.length, // 今日事假人数，来自健康记录
          completionRate: studentIds.size > 0
            ? Math.round((classRecords.length / (studentIds.size * 3)) * 100)
            : 0, // 完成率，来自健康记录
        };
      });

    } else {
      // 班主任：本班统计
      const classId = user.classId;
      
      if (!classId) {
        return NextResponse.json(
          { success: false, error: '未绑定班级' },
          { status: 400 }
        );
      }

      // 班主任账号的 classId 是班级 ID（如 "class_4c29908577144b5f"）
      // 但学生表中的 classId 是班级名称（如 "一年级4班"）
      // 需要先查找班级名称
      const classData = await classManager.getClassById(classId);
      
      if (!classData) {
        return NextResponse.json(
          { success: false, error: '班级不存在' },
          { status: 404 }
        );
      }

      // 使用班级名称查询学生
      const classStudents = await studentManager.getStudents({
        filters: { classId: classData.name }, // 使用班级名称
        limit: 10000,
      });

      const allRecords = await healthRecordManager.getHealthRecords({ limit: 10000 });

      // 今日记录
      const todayRecords = allRecords.filter(r => {
        const recordDate = format(new Date(r.date), 'yyyy-MM-dd');
        const student = classStudents.find(s => s.id === r.studentId);
        return recordDate === today && student;
      });

      // 今日异常记录
      const todayAbnormal = todayRecords.filter(r => r.healthStatus === 'abnormal');
      const todayLeave = todayRecords.filter(r => r.healthStatus === 'leave');

      // 检查完成率
      const completionRate = classStudents.length > 0
        ? Math.round((todayRecords.length / (classStudents.length * 3)) * 100)
        : 0;

      stats = {
        totalStudents: classStudents.length,
        todayAbnormal: todayAbnormal.length,
        todayLeave: todayLeave.length,
        completionRate: Math.min(completionRate, 100),
        totalClasses: 1,
        totalTeachers: 0,
      };

      // 班主任只看到自己的统计
      teachers = [{
        id: user.id,
        name: user.name,
        phone: user.phone || '',
        classId: classId,
        className: classData.name,
        studentCount: classStudents.length,
        todayAbnormal: todayAbnormal.length,
        todayLeave: todayLeave.length,
        completionRate: Math.min(completionRate, 100),
      }];
    }

    return NextResponse.json({
      success: true,
      data: {
        stats,
        teachers,
        today,
      },
    });
  } catch (error) {
    console.error('Overview API error:', error);
    return NextResponse.json(
      { success: false, error: '获取统计数据失败' },
      { status: 500 }
    );
  }
}
