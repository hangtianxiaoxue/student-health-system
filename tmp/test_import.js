const XLSX = require('xlsx');

// 创建测试数据
const test_data = [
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
    '三年级3班',  // 这个班级可能不存在
    '王五',
    '男',
    '420116201803035678',
    '2018-03-03',
    '2024',
    '王父',
    '13700137000',
    '湖北省武汉市黄陂区天河街道XX号',
    '李老师',
    '13700137001'
  ],
  [
    '三年级3班',
    '赵六',
    '女',
    '420116201804049012',
    '2018-04-04',
    '2024',
    '赵母',
    '13700137002',
    '湖北省武汉市黄陂区天河街道XX号',
    '李老师',
    '13700137001'
  ],
];

// 创建工作表
const worksheet = XLSX.utils.aoa_to_sheet(test_data);

// 创建工作簿
const workbook = XLSX.utils.book_new();
XLSX.utils.book_append_sheet(workbook, worksheet, '学生信息');

// 保存文件
XLSX.writeFile(workbook, '/tmp/test_import.xlsx');

console.log('Test file created: /tmp/test_import.xlsx');
