import { NextRequest, NextResponse } from 'next/server';
import { healthRecordManager, classManager, studentManager } from '@/storage/database';
import { getSession, canAccessAllData, canAccessClass } from '@/lib/session';
import { getStartOfDay, getEndOfDay } from '@/lib/date-utils';

export async function GET(request: NextRequest) {
  try {
    const user = await getSession();

    if (!user) {
      return NextResponse.json(
        { success: false, error: '未登录' },
        { status: 401 }
      );
    }

    const searchParams = request.nextUrl.searchParams;
    const date = searchParams.get('date');
    const classId = searchParams.get('classId');
    const checkType = searchParams.get('checkType');
    const studentName = searchParams.get('studentName');

    let records = await healthRecordManager.getHealthRecords({ limit: 1000000 });

    // 过滤记录 - 使用数据库层面的日期范围查询，确保与查询页面一致
    if (date) {
      // 使用与查询页面相同的日期范围查询方式
      const recordConditions: any = {
        limit: 1000000,
        filters: {
          dateRange: {
            start: new Date(date),
            end: new Date(date),
          },
        },
      };
      
      // 使用 UTC 方法设置开始日期为当天 00:00:00
      recordConditions.filters.dateRange.start = getStartOfDay(recordConditions.filters.dateRange.start);
      // 使用 UTC 方法设置结束日期为当天 23:59:59.999
      recordConditions.filters.dateRange.end = getEndOfDay(recordConditions.filters.dateRange.end);
      
      records = await healthRecordManager.getHealthRecords(recordConditions);
    }

    if (classId && classId !== 'all') {
      // 校医可以查看所有班级，班主任只能查看本班
      if (user.role === 'doctor') {
        // 校医可以查看指定班级
        const classStudents = await studentManager.getStudents({
          filters: { classId },
          limit: 1000000,
        });
        const studentIds = new Set(classStudents.map(s => s.id));
        records = records.filter(r => studentIds.has(r.studentId));
      } else if (user.role === 'teacher') {
        // 班主任只能查看本班
        if (classId !== user.classId) {
          return NextResponse.json(
            { success: false, error: '权限不足，只能查看本班记录' },
            { status: 403 }
          );
        }
        const classStudents = await studentManager.getStudents({
          filters: { classId },
          limit: 1000000,
        });
        const studentIds = new Set(classStudents.map(s => s.id));
        records = records.filter(r => studentIds.has(r.studentId));
      } else {
        return NextResponse.json(
          { success: false, error: '权限不足' },
          { status: 403 }
        );
      }
    } else {
      // 没有指定班级或选择"全部班级"
      if (user.role === 'teacher') {
        // 班主任默认只能查看本班数据
        if (user.classId) {
          const classStudents = await studentManager.getStudents({
            filters: { classId: user.classId },
            limit: 1000000,
          });
          const studentIds = new Set(classStudents.map(s => s.id));
          records = records.filter(r => studentIds.has(r.studentId));
        } else {
          // 班主任没有分配班级，返回空列表
          records = [];
        }
      }
      // 校医可以查看所有班级，不需要过滤
    }

    if (checkType) {
      records = records.filter(r => r.checkType === checkType);
    }

    if (studentName) {
      records = records.filter(r => {
        const name = (r as any).studentName || (r as any).student?.name || '';
        return name.includes(studentName);
      });
    }

    return NextResponse.json({ success: true, data: records });
  } catch (error) {
    console.error('Get health records error:', error);
    return NextResponse.json(
      { success: false, error: '获取健康记录失败' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getSession();

    if (!user) {
      return NextResponse.json(
        { success: false, error: '未登录' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { studentId, date, checkType, healthStatus, symptoms, disposition } = body;

    // 获取学生信息
    const student = await studentManager.getStudentById(studentId);
    if (!student) {
      return NextResponse.json(
        { success: false, error: '学生不存在' },
        { status: 404 }
      );
    }

    // 权限控制：班主任只能为本班学生创建记录
    if (user.role === 'teacher' && student.classId !== user.classId) {
      return NextResponse.json(
        { success: false, error: '权限不足，只能为本班学生创建记录' },
        { status: 403 }
      );
    }

    // 检查是否已存在相同date、studentId和checkType的记录
    // 使用 UTC 方法设置日期范围，确保一致性
    const dateRangeStart = getStartOfDay(new Date(date));
    const dateRangeEnd = getEndOfDay(new Date(date));

    const existingRecords = await healthRecordManager.getHealthRecords({
      filters: {
        studentId,
        checkType,
        dateRange: {
          start: dateRangeStart,
          end: dateRangeEnd,
        },
      },
      limit: 1000000,
    });

    const existingRecord = existingRecords[0];

    if (existingRecord) {
      // 如果记录已存在，更新该记录
      const updatedRecord = await healthRecordManager.updateHealthRecord(existingRecord.id, {
        healthStatus,
        symptoms,
        disposition,
        checkedBy: user.id,
        isAutoFill: false,  // 标记为手动修改的记录
      });

      return NextResponse.json({ success: true, data: updatedRecord });
    }

    // 如果记录不存在，创建新记录
    const record = await healthRecordManager.createHealthRecord({
      studentId,
      date: new Date(date),
      checkType,
      healthStatus,
      symptoms,
      disposition,
      checkedBy: user.id,
      isAutoFill: false,  // 手动创建的记录，标记为非自动填充
    });

    return NextResponse.json({ success: true, data: record });
  } catch (error) {
    console.error('Create health record error:', error);
    return NextResponse.json(
      { success: false, error: '创建健康记录失败' },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const user = await getSession();

    if (!user) {
      return NextResponse.json(
        { success: false, error: '未登录' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { id, ...updateData } = body;

    // 获取记录信息
    const record = await healthRecordManager.getHealthRecordById(id);
    if (!record) {
      return NextResponse.json(
        { success: false, error: '记录不存在' },
        { status: 404 }
      );
    }

    // 获取学生信息
    const student = await studentManager.getStudentById(record.studentId);
    if (!student) {
      return NextResponse.json(
        { success: false, error: '学生不存在' },
        { status: 404 }
      );
    }

    // 权限控制：班主任只能修改本班学生的记录
    if (user.role === 'teacher' && student.classId !== user.classId) {
      return NextResponse.json(
        { success: false, error: '权限不足，只能修改本班学生的记录' },
        { status: 403 }
      );
    }

    // 手动更新记录时，将 isAutoFill 设置为 false，表示这是手动修改的记录
    const updatedData = {
      ...updateData,
      isAutoFill: false,  // 标记为手动修改的记录
      // 如果健康状态为正常，清除症状
      symptoms: updateData.healthStatus === 'normal' ? null : updateData.symptoms,
    };

    const updatedRecord = await healthRecordManager.updateHealthRecord(id, updatedData);

    return NextResponse.json({ success: true, data: updatedRecord });
  } catch (error) {
    console.error('Update health record error:', error);
    return NextResponse.json(
      { success: false, error: '更新健康记录失败' },
      { status: 500 }
    );
  }
}
