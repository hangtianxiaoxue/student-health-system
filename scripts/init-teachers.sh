#!/bin/bash

echo "正在初始化班主任账号..."

# 调用API提取班主任信息
echo "1. 从学生数据中提取班主任信息..."
EXTRACT_RESPONSE=$(curl -s -X GET http://localhost:5000/api/admin/extract-teachers \
  -H 'Content-Type: application/json' \
  -c /tmp/cookies.txt)

echo "提取结果: $EXTRACT_RESPONSE"

# 检查是否提取成功
TEACHER_COUNT=$(echo $EXTRACT_RESPONSE | grep -o '"count":[0-9]*' | grep -o '[0-9]*')
echo "找到 $TEACHER_COUNT 位班主任"

if [ -z "$TEACHER_COUNT" ] || [ "$TEACHER_COUNT" -eq 0 ]; then
  echo "没有找到班主任信息，请先导入学生数据"
  exit 1
fi

# 提取班主任数据
TEACHERS=$(echo $EXTRACT_RESPONSE | grep -o '"data":\[[^]]*\]' | sed 's/"data"://')

# 创建班主任账号
echo "2. 创建班主任账号..."
CREATE_RESPONSE=$(curl -s -X POST http://localhost:5000/api/admin/create-teachers \
  -H 'Content-Type: application/json' \
  -b /tmp/cookies.txt \
  -d "{\"teachers\":$TEACHERS}")

echo "创建结果: $CREATE_RESPONSE"

# 清理
rm -f /tmp/cookies.txt

echo "班主任账号初始化完成！"
echo ""
echo "班主任登录信息："
echo "  - 用户名：班主任姓名"
echo "  - 密码：123456"
