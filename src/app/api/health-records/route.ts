import { NextRequest, NextResponse } from 'next/server';
import { healthRecordManager } from '@/storage/database';
import { getSession, canAccessAllData, canAccessClass } from '@/lib/session';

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

    let records = await healthRecordManager.getHealthRecords({ limit: 10000 });

    // 过滤记录
    if (date) {
      records = records.filter(r => {
        const recordDate = new Date(r.date).toISOString().split('T')[0];
        return recordDate === date;
      });
    }

    if (classId && classId !== 'all') {
      // 校医可以查看所有班级，班主任可以查看所有班级（只读）
      if (user.role === 'doctor' || user.role === 'teacher') {
        records = records.filter(r => {
          const studentClass = (r as any).classId || (r as any).student?.classId;
          return studentClass === classId;
        });
      } else {
        return NextResponse.json(
          { success: false, error: '权限不足' },
          { status: 403 }
        );
      }
    } else if (user.role === 'teacher') {
      // 班主任默认查看本班数据
      records = records.filter(r => {
        const studentClass = (r as any).classId || (r as any).student?.classId;
        return studentClass === user.classId;
      });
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

    // 检查是否已存在相同的记录
    const existingRecords = await healthRecordManager.getHealthRecords({
      filters: {
        studentId,
        checkType,
      },
    });

    const existingRecord = existingRecords.find(r => {
      const recordDate = new Date(r.date).toISOString().split('T')[0];
      const targetDate = new Date(date).toISOString().split('T')[0];
      return recordDate === targetDate;
    });

    if (existingRecord) {
      // 如果记录已存在，更新它
      const updatedRecord = await healthRecordManager.updateHealthRecord(existingRecord.id, {
        healthStatus,
        symptoms,
        disposition,
        checkedBy: user.id,
      });

      if (!updatedRecord) {
        return NextResponse.json(
          { success: false, error: '更新健康记录失败' },
          { status: 500 }
        );
      }

      return NextResponse.json({ 
        success: true, 
        data: updatedRecord,
        message: '记录已存在，已更新'
      });
    }

    // 创建新记录
    const record = await healthRecordManager.createHealthRecord({
      studentId,
      date: new Date(date),
      checkType,
      healthStatus,
      symptoms,
      disposition,
      checkedBy: user.id,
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

    const record = await healthRecordManager.updateHealthRecord(id, updateData);

    return NextResponse.json({ success: true, data: record });
  } catch (error) {
    console.error('Update health record error:', error);
    return NextResponse.json(
      { success: false, error: '更新健康记录失败' },
      { status: 500 }
    );
  }
}
