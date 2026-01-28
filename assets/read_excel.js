const XLSX = require('xlsx');
const fs = require('fs');
const path = require('path');

// 读取 Excel 文件
const filePath = __dirname + '/000.xlsx';
const workbook = XLSX.readFile(filePath);

// 输出工作表名称
console.log('工作表:', workbook.SheetNames);

// 读取第一个工作表
const sheetName = workbook.SheetNames[0];
const worksheet = workbook.Sheets[sheetName];

// 转换为 JSON（包含第一行作为列名）
const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

// 输出前 10 行
console.log('\n数据内容（前10行）：');
jsonData.slice(0, 10).forEach((row, index) => {
  console.log(`第${index + 1}行:`, row);
});

// 输出列名（第一行）
if (jsonData.length > 0) {
  console.log('\n列名:', jsonData[0]);
}
