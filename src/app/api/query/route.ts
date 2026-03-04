import { NextRequest, NextResponse } from 'next/server';
import { studentManager, healthRecordManager, classManager } from '@/storage/database';
import { getSession, canAccessAllData, canAccessClass } from '@/lib/session';

export async function POST(request: NextRequest) {
  try {
    const user = await getSession(request);
    
    console.log('API Query - Session check:', user ? `User: ${user.username}, Role: ${user.role}` : 'No session found');
    
    if (!user) {
      console.log('API Query - No session, returning 401');
      return NextResponse.json(
        { success: false, error: '请先登录' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { startDate, endDate, classId, healthStatus } = body;
    
    console.log('API Query - Request body:', { startDate, endDate, classId, healthStatus });

    const isDoctor = user.role === 'doctor';

    // 构建查询条件
    const conditions: any = {
      skip: 0,
      limit: 10000, // 获取足够多的数据
    };

    // 班主任只能查询自己班级的数据
    if (!isDoctor && user.classId) {
      conditions.filters = {
        classId: user.classId,
      };
    } else if (classId && classId !== 'all') {
      conditions.filters = {
        classId,
      };
    }

    // 获取所有学生
    const students = await studentManager.getStudents(conditions);

    // 获取所有班级
    const allClasses = await classManager.getAllClasses();

    // 构建健康记录查询条件
    const recordConditions: any = {
      limit: 100000,
    };

    // 添加日期范围过滤（使用数据库查询优化性能）
    if (startDate || endDate) {
      const dateRange: { start: Date; end: Date } = {} as any;
      
      if (startDate) {
        // 将开始日期设置为当天的 00:00:00
        const start = new Date(startDate);
        start.setHours(0, 0, 0, 0);
        dateRange.start = start;
      }
      
      if (endDate) {
        // 将结束日期设置为当天的 23:59:59.999
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        dateRange.end = end;
      }
      
      if (startDate || endDate) {
        recordConditions.filters = {
          ...recordConditions.filters,
          dateRange,
        };
      }
    }

    // 获取健康记录
    const healthRecords = await healthRecordManager.getHealthRecords(recordConditions);

    // 过滤健康记录（班级和健康状况过滤）
    let filteredRecords = healthRecords;

    // 按班级过滤
    if (classId && classId !== 'all') {
      const classStudentIds = students.map(s => s.id);
      filteredRecords = filteredRecords.filter(record => classStudentIds.includes(record.studentId));
    } else if (isDoctor) {
      // 校医查询全部班级，需要确保有学生数据
      const allStudentIds = students.map(s => s.id);
      filteredRecords = filteredRecords.filter(record => allStudentIds.includes(record.studentId));
    }

    // 按健康状况过滤
    if (healthStatus && healthStatus !== 'all') {
      filteredRecords = filteredRecords.filter(record => record.healthStatus === healthStatus);
    }

    // 组合数据
    const results = filteredRecords
      .map(record => {
        const student = students.find(s => s.id === record.studentId);
        
        // 如果找不到学生，跳过这条记录
        if (!student) {
          return null;
        }
        
        const classData = allClasses.find(c => c.id === student.classId);

        const checkTypeMap: Record<string, string> = {
          'morning': '晨检',
          'noon': '午检',
          'evening': '晚检',
        };

        const healthStatusMap: Record<string, string> = {
          'normal': '正常',
          'abnormal': '异常',
          'leave': '事假',
        };

        return {
          id: record.id,
          studentId: record.studentId,
          date: new Date(record.date).toISOString().split('T')[0],
          className: classData?.name || student.classId,
          studentName: student.name,
          guardianName: student.guardianName,
          guardianPhone: student.guardianPhone1,
          address: student.address,
          headTeacherName: student.headTeacherName,
          headTeacherPhone: student.headTeacherPhone,
          checkType: checkTypeMap[record.checkType] || record.checkType,
          healthStatus: healthStatusMap[record.healthStatus] || record.healthStatus,
          symptoms: record.symptoms || '',
          disposition: record.disposition || '',
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);

    return NextResponse.json({
      success: true,
      data: results,
    });
  } catch (error) {
    console.error('Query error:', error);
    return NextResponse.json(
      { success: false, error: '查询失败' },
      { status: 500 }
    );
  }
}
