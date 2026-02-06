import { NextRequest, NextResponse } from 'next/server';
import * as XLSX from 'xlsx';
import { studentManager, classManager } from '@/storage/database';
import { getSession, canAccessAllData, canAccessClass } from '@/lib/session';
import type { Class } from '@/storage/database';
import { v4 as uuidv4 } from 'uuid';

export async function POST(request: NextRequest) {
  try {
    console.log('Import students - Starting import process');
    
    // 调试信息：打印所有 cookies
    const allCookies = request.cookies.getAll();
    console.log('Import students - All cookies:', allCookies.map(c => ({ name: c.name, value: c.value.substring(0, 20) + '...' })));
    console.log('Import students - Session cookie exists:', !!request.cookies.get('session'));
    
    const user = await getSession(request);
    
    if (!user) {
      console.error('Import students - No session found');
      return NextResponse.json(
        { success: false, error: '请先登录' },
        { status: 401 }
      );
    }
    
    console.log('Import students - User:', user.username, user.role);

    // 校医可以导入所有数据，班主任只能导入自己班级的数据
    const isDoctor = user.role === 'doctor';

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
      console.error('Import students - No data in Excel file');
      return NextResponse.json(
        { success: false, error: '文件内容为空' },
        { status: 400 }
      );
    }

    console.log('Import students - First row (header):', jsonData[0]);
    console.log('Import students - Total data rows:', jsonData.length);

    // 批量导入学生数据
    console.log('Processing Excel data, total rows:', jsonData.length);
    
    const studentsToImport = jsonData.map((row: any, index: number) => {
      // 跳过表头（第一行是"班级"、"姓名"等）
      if (index === 0 && typeof row[0] === 'string') {
        return null;
      }

      // 提取数据（根据用户提供的 Excel 格式）
      // 格式：班级, 姓名, 性别, 身份证号, 出生日期, 入学年份, 监护人姓名, 监护人电话, 家庭住址, 班主任, 班主任电话
      const className = String(row[0] || '');
      const name = String(row[1] || '');
      const gender = String(row[2] || '男');
      // row[3] 是身份证号（暂不使用）
      // row[4] 是出生日期（暂不使用）
      // row[5] 是入学年份（暂不使用）
      const guardianName = String(row[6] || '');
      const guardianPhones = String(row[7] || '');
      const address = String(row[8] || '');
      const headTeacherName = String(row[9] || '');
      const headTeacherPhone = String(row[10] || '');

      if (!name.trim() || !className.trim()) {
        return null;
      }

      // 解析监护人电话（可能有多个，用逗号分隔）
      const phones = guardianPhones
        .split(/[,，]/)
        .map((p: string) => p.trim())
        .filter((p: string) => p);

      return {
        name: name.trim(),
        gender: gender.trim() || '男',
        guardianName: guardianName.trim() || name + '的家长',
        guardianPhone1: phones[0] || '',
        guardianPhone2: phones[1] || null,
        address: address.trim(),
        classId: className.trim(), // 使用班级名称作为 classId
        headTeacherName: headTeacherName.trim(),
        headTeacherPhone: headTeacherPhone.trim(),
      };
    }).filter((s): s is Exclude<typeof s, null> => s !== null);

    console.log('Import students - Valid students after filtering:', studentsToImport.length);
    console.log('Import students - Sample student:', studentsToImport[0]);

    if (studentsToImport.length === 0) {
      console.error('Import students - No valid student data after parsing');
      return NextResponse.json(
        { success: false, error: '没有有效的学生数据，请检查文件格式是否正确' },
        { status: 400 }
      );
    }

    // 校验数据格式
    console.log('Import students - Validating data for', studentsToImport.length, 'students');
    
    const errors: string[] = [];
    studentsToImport.forEach((student, idx) => {
      const rowNum = idx + 2; // Excel 行号（从第2行开始）
      if (!student.name || student.name.trim() === '') {
        errors.push(`第 ${rowNum} 行：缺少姓名`);
      }
      if (!student.gender || (student.gender !== '男' && student.gender !== '女')) {
        errors.push(`第 ${rowNum} 行：性别必须是"男"或"女"（当前值："${student.gender}"）`);
      }
      if (!student.classId || student.classId.trim() === '') {
        errors.push(`第 ${rowNum} 行：缺少班级信息`);
      }
      // 如果有监护人电话，验证格式
      if (student.guardianPhone1 && student.guardianPhone1.trim() !== '') {
        if (!/^\d{11}$/.test(student.guardianPhone1.trim())) {
          errors.push(`第 ${rowNum} 行：监护人电话格式错误，应为11位数字（当前值："${student.guardianPhone1}"）`);
        }
      }
    });

    console.log('Import students - Validation errors:', errors);

    if (errors.length > 0) {
      console.error('Import students - Data format validation failed');
      return NextResponse.json(
        { success: false, error: '数据格式错误', details: errors },
        { status: 400 }
      );
    }

    // 提取所有班级信息（班级名称 -> grade）
    const classInfoMap = new Map<string, { grade: string | null; classId: string }>();
    studentsToImport.forEach(student => {
      const className = student.classId;
      if (!classInfoMap.has(className)) {
        // 从班级名称中提取年级（如"二年级1班" -> "二年级"）
        const gradeMatch = className.match(/(一|二|三|四|五|六)年级/);
        const grade = gradeMatch ? gradeMatch[0] : null;
        classInfoMap.set(className, { grade, classId: '' });
      }
    });

    // 自动创建不存在的班级
    const createdClasses: Class[] = [];
    for (const [className, info] of classInfoMap.entries()) {
      const existingClass = await classManager.getClassByName(className);
      if (!existingClass) {
        const newClass = await classManager.createClass({
          id: `class_${uuidv4().replace(/-/g, '').substring(0, 16)}`, // 生成简短的唯一ID
          name: className,
          grade: info.grade || '',
        });
        createdClasses.push(newClass);
        // 更新班级信息映射，使用正确的班级ID
        classInfoMap.set(className, { grade: info.grade, classId: newClass.id });
      } else {
        // 班级已存在，使用现有班级ID
        classInfoMap.set(className, { grade: info.grade, classId: existingClass.id });
      }
    }

    // 更新学生的 classId 为正确的班级ID
    studentsToImport.forEach(student => {
      const classInfo = classInfoMap.get(student.classId);
      if (classInfo && classInfo.classId) {
        student.classId = classInfo.classId;
      }
    });

    // 批量创建学生
    const createdStudents = await studentManager.batchCreateStudents(studentsToImport);

    return NextResponse.json({
      success: true,
      message: '导入成功',
      importedCount: createdStudents.length,
      totalCount: studentsToImport.length,
      createdClasses: createdClasses.length,
    });
  } catch (error) {
    console.error('Import error:', error);
    return NextResponse.json(
      { success: false, error: '导入失败：' + (error as Error).message },
      { status: 500 }
    );
  }
}
