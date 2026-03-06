import { NextRequest, NextResponse } from 'next/server';
import { healthRecordManager, studentManager, classManager } from '@/storage/database';
import { getSession } from '@/lib/session';
import { format } from 'date-fns';
import * as XLSX from 'xlsx';

export async function GET(request: NextRequest) {
  try {
    const user = await getSession(request);
    
    if (!user) {
      return NextResponse.json(
        { success: false, error: '未登录' },
        { status: 401 }
      );
    }

    const searchParams = request.nextUrl.searchParams;
    const dateStr = searchParams.get('date');
    const classId = searchParams.get('classId');

    if (!dateStr) {
      return NextResponse.json(
        { success: false, error: '缺少日期参数' },
        { status: 400 }
      );
    }

    const date = new Date(dateStr);

    // 获取班级列表
    const classes = await classManager.getClasses({ limit: 1000 });
    const classMap = new Map(classes.map(c => [c.id, c.name]));

    // 获取学生列表
    let students;
    if (classId && classId !== 'all') {
      students = await studentManager.getStudentsByClass(classId);
    } else {
      students = await studentManager.getStudents({ limit: 100000 });
    }

    // 获取健康记录 - 使用字符串日期过滤以确保一致性
    const allRecords = await healthRecordManager.getHealthRecords({ limit: 100000 });

    // 过滤记录 - 使用 format 函数确保时区一致性（与前端页面一致）
    const records = allRecords.filter(r => {
      const recordDate = format(new Date(r.date), 'yyyy-MM-dd');
      return recordDate === dateStr;
    });

    // 构建记录映射：studentId -> checkType -> record
    const recordsMap = new Map<string, Map<string, any>>();
    records.forEach(record => {
      if (!recordsMap.has(record.studentId)) {
        recordsMap.set(record.studentId, new Map());
      }
      recordsMap.get(record.studentId)!.set(record.checkType, record);
    });

    // 准备导出数据
    const exportData = [
      [
        '班级',
        '学生姓名',
        '性别',
        '晨检状态',
        '晨检症状',
        '晨检处置',
        '午检状态',
        '午检症状',
        '午检处置',
        '晚检状态',
        '晚检症状',
        '晚检处置',
        '监护人',
        '监护人电话',
        '班主任姓名',
        '班主任电话',
      ],
    ];

    students.forEach(student => {
      const studentRecords = recordsMap.get(student.id);
      const morningRecord = studentRecords?.get('morning');
      const noonRecord = studentRecords?.get('noon');
      const eveningRecord = studentRecords?.get('evening');

      const row = [
        classMap.get(student.classId) || student.classId,
        student.name,
        student.gender,
        morningRecord?.healthStatus === 'normal' ? '正常' : morningRecord?.healthStatus === 'abnormal' ? '异常' : morningRecord?.healthStatus === 'leave' ? '事假' : '未检测',
        morningRecord?.symptoms || '',
        morningRecord?.disposition || '',
        noonRecord?.healthStatus === 'normal' ? '正常' : noonRecord?.healthStatus === 'abnormal' ? '异常' : noonRecord?.healthStatus === 'leave' ? '事假' : '未检测',
        noonRecord?.symptoms || '',
        noonRecord?.disposition || '',
        eveningRecord?.healthStatus === 'normal' ? '正常' : eveningRecord?.healthStatus === 'abnormal' ? '异常' : eveningRecord?.healthStatus === 'leave' ? '事假' : '未检测',
        eveningRecord?.symptoms || '',
        eveningRecord?.disposition || '',
        student.guardianName,
        student.guardianPhone1,
        student.headTeacherName,
        student.headTeacherPhone,
      ];

      exportData.push(row);
    });

    // 创建工作表
    const worksheet = XLSX.utils.aoa_to_sheet(exportData);

    // 设置列宽
    worksheet['!cols'] = [
      { wch: 12 }, // 班级
      { wch: 10 }, // 学生姓名
      { wch: 6 },  // 性别
      { wch: 8 },  // 晨检状态
      { wch: 20 }, // 晨检症状
      { wch: 20 }, // 晨检处置
      { wch: 8 },  // 午检状态
      { wch: 20 }, // 午检症状
      { wch: 20 }, // 午检处置
      { wch: 8 },  // 晚检状态
      { wch: 20 }, // 晚检症状
      { wch: 20 }, // 晚检处置
      { wch: 12 }, // 监护人
      { wch: 18 }, // 监护人电话
      { wch: 10 }, // 班主任姓名
      { wch: 14 }, // 班主任电话
    ];

    // 创建工作簿
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, '晨午晚检记录');

    // 生成 buffer
    const buffer = XLSX.write(workbook, {
      bookType: 'xlsx',
      type: 'buffer',
    }) as Buffer;

    // 返回文件
    const fileName = `晨午晚检记录_${dateStr}.xlsx`;
    const encodedFileName = encodeURIComponent(fileName);

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: new Headers({
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="${encodedFileName}"`,
        'Content-Length': buffer.length.toString(),
      }),
    });
  } catch (error) {
    console.error('Export health records error:', error);
    return NextResponse.json(
      { success: false, error: '导出失败：' + (error as Error).message },
      { status: 500 }
    );
  }
}
