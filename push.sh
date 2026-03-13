#!/bin/bash

echo "==================================="
echo "   代码推送脚本"
echo "==================================="
echo ""
echo "正在推送代码到 GitHub..."
echo ""
echo "仓库地址：https://github.com/hangtianxiaoxue/student-health-system.git"
echo ""
echo "请按照提示输入："
echo "1. Username: hangtianxiaoxue"
echo "2. Password: 粘贴你的 GitHub Personal Access Token"
echo ""
echo "⚠️  注意：密码输入时不会显示任何字符，这是正常的"
echo ""

git push -u origin main

if [ $? -eq 0 ]; then
    echo ""
    echo "==================================="
    echo "   ✅ 推送成功！"
    echo "==================================="
    echo ""
    echo "接下来请访问 Vercel 部署项目："
    echo "1. 访问：https://vercel.com"
    echo "2. 使用 GitHub 账号登录"
    echo "3. 导入 hangtianxiaoxue/student-health-system 仓库"
    echo "4. 点击 Deploy"
    echo "5. 等待 2-3 分钟完成部署"
    echo ""
else
    echo ""
    echo "==================================="
    echo "   ❌ 推送失败"
    echo "==================================="
    echo ""
    echo "请检查："
    echo "1. Personal Access Token 是否正确"
    echo "2. Token 是否有 repo 权限"
    echo "3. 网络连接是否正常"
    echo ""
fi
