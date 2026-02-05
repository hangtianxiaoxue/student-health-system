import { NextRequest, NextResponse } from 'next/server';
import { studentManager, healthRecordManager, classManager, userManager } from '@/storage/database';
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

      // 创建班级名称到班级的映射
      const classMap = new Map<string, typeof allClasses[0]>();
      allClasses.forEach(cls => {
        classMap.set(cls.id, cls);
      });

      // 获取所有班主任
      const allTeachers = await userManager.getTeachers();
      
      // 创建班级 ID 到班主任的映射
      const teacherByClass = new Map<string, typeof allTeachers[0]>();
      allTeachers.forEach(teacher => {
        if (teacher.classId) {
          teacherByClass.set(teacher.classId, teacher);
        }
      });

      // 获取所有班主任统计
      teachers = allClasses.map(cls => {
        // 使用班级名称来匹配学生（因为学生表中的 classId 存储的是班级名称）
        const classStudents = allStudents.filter(s => s.classId === cls.name);
        
        // 过滤今日记录 - 使用studentId直接匹配，避免重复查找
        const classStudentIds = new Set(classStudents.map(s => s.id));
        const classRecords = todayRecords.filter(r => classStudentIds.has(r.studentId));
        
        const classAbnormal = classRecords.filter(r => r.healthStatus === 'abnormal');
        const classLeave = classRecords.filter(r => r.healthStatus === 'leave');
        
        // 获取该班级的班主任信息
        const teacherInfo = teacherByClass.get(cls.id);
        
        return {
          id: cls.id,
          name: teacherInfo?.name || cls.name, // 如果没有班主任信息，使用班级名称
          phone: teacherInfo?.phone || '', // 班主任电话
          className: cls.name, // 班级名称，用于前端展示和匹配
          studentCount: classStudents.length,
          todayAbnormal: classAbnormal.length,
          todayLeave: classLeave.length,
          completionRate: classStudents.length > 0
            ? Math.round((classRecords.length / (classStudents.length * 3)) * 100)
            : 0,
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
