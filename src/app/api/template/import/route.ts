import { NextResponse } from 'next/server';
import * as XLSX from 'xlsx';

export async function GET() {
  try {
    // 创建模板数据
    const templateData = [
      [
        '班级',
        '姓名',
        '性别',
        '身份证号',
        '出生日期',
        '入学年份',
        '监护人姓名',
        '监护人电话',
        '家庭住址',
        '班主任',
        '班主任电话'
      ],
      [
        '二年级1班',
        '张三',
        '男',
        '420116201801011234',
        '2018-01-01',
        '2024',
        '张父',
        '13800138000',
        '湖北省武汉市黄陂区天河街道XX号',
        '王老师',
        '13900139000'
      ],
      [
        '二年级1班',
        '李四',
        '女',
        '420116201802025678',
        '2018-02-02',
        '2024',
        '李母',
        '13900139000',
        '湖北省武汉市黄陂区天河街道XX号',
        '王老师',
        '13900139000'
      ],
    ];

    // 创建工作表
    const worksheet = XLSX.utils.aoa_to_sheet(templateData);

    // 设置列宽
    worksheet['!cols'] = [
      { wch: 12 }, // 班级
      { wch: 10 }, // 姓名
      { wch: 6 },  // 性别
      { wch: 20 }, // 身份证号
      { wch: 12 }, // 出生日期
      { wch: 10 }, // 入学年份
      { wch: 12 }, // 监护人姓名
      { wch: 18 }, // 监护人电话
      { wch: 30 }, // 家庭住址
      { wch: 10 }, // 班主任
      { wch: 14 }, // 班主任电话
    ];

    // 创建工作簿
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, '学生信息');

    // 生成 buffer
    const excelBuffer = XLSX.write(workbook, {
      bookType: 'xlsx',
      type: 'buffer',
    });

    // 返回文件
    return new NextResponse(excelBuffer, {
      headers: {
        'Content-Type':
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': 'attachment; filename="学生信息导入模板.xlsx"',
      },
    });
  } catch (error) {
    console.error('Download template error:', error);
    return NextResponse.json(
      { success: false, error: '下载模板失败' },
      { status: 500 }
    );
  }
}
