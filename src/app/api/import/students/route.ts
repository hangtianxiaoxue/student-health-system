import { NextRequest, NextResponse } from 'next/server';
import * as XLSX from 'xlsx';
import { studentManager, classManager } from '@/storage/database';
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

    const formData = await request.formData();
    const file = formData.get('file') as File;
    
    if (!file) {
      return NextResponse.json(
        { success: false, error: '请选择文件' },
        { status: 400 }
      );
    }

    // 读取 Excel 文件
    const arrayBuffer = await file.arrayBuffer();
    const workbook = XLSX.read(arrayBuffer, { type: 'array' });
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

    if (!jsonData || jsonData.length === 0) {
      return NextResponse.json(
        { success: false, error: '文件内容为空' },
        { status: 400 }
      );
    }

    // 批量导入学生数据
    const studentsToImport = jsonData.map((row: any, index: number) => {
      // 跳过表头（如果存在）
      if (index === 0 && typeof row[Object.keys(row)[0]] === 'string') {
        return null;
      }

      // 提取数据（根据实际 Excel 格式）
      const className = row['班级'] || row[0] || '';
      const name = row['姓名'] || row[1] || '';
      const gender = row['性别'] || row[2] || '男';
      const guardianName = row['监护人姓名'] || row[3] || '';
      const guardianPhone1 = row['监护人电话1'] || row[4] || '';
      const guardianPhone2 = row['监护人电话2'] || row[5] || '';
      const address = row['家庭住址'] || row[6] || '';
      const headTeacherName = row['班主任'] || row[7] || '';
      const headTeacherPhone = row['班主任电话'] || row[8] || '';

      if (!name || !className) {
        return null;
      }

      return {
        name,
        gender: gender || '男',
        guardianName: guardianName || name + '的家长',
        guardianPhone1: guardianPhone1 || '',
        guardianPhone2: guardianPhone2 || null,
        address: address || '',
        classId: className, // 使用班级名称作为 classId
        headTeacherName: headTeacherName || '',
        headTeacherPhone: headTeacherPhone || '',
      };
    }).filter((s): s is Exclude<typeof s, null> => s !== null);

    if (studentsToImport.length === 0) {
      return NextResponse.json(
        { success: false, error: '没有有效的学生数据' },
        { status: 400 }
      );
    }

    // 批量创建学生
    const createdStudents = await studentManager.batchCreateStudents(studentsToImport);

    return NextResponse.json({
      success: true,
      message: '导入成功',
      importedCount: createdStudents.length,
      totalCount: studentsToImport.length,
    });
  } catch (error) {
    console.error('Import error:', error);
    return NextResponse.json(
      { success: false, error: '导入失败：' + (error as Error).message },
      { status: 500 }
    );
  }
}
