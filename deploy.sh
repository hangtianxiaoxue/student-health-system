#!/bin/bash

# 快速部署脚本 - 部署到 Vercel

echo "==================================="
echo "   学生健康管理系统 - 快速部署"
echo "==================================="
echo ""

# 检查是否已安装 Vercel CLI
if ! command -v vercel &> /dev/null; then
    echo "❌ 未检测到 Vercel CLI"
    echo "正在安装 Vercel CLI..."
    npm install -g vercel
    echo "✅ Vercel CLI 安装完成"
else
    echo "✅ 已检测到 Vercel CLI"
fi

echo ""
echo "📋 部署前检查..."
echo ""

# 检查是否已初始化 Git
if [ ! -d ".git" ]; then
    echo "⚠️  未检测到 Git 仓库"
    echo "请先初始化 Git 仓库并推送到 GitHub"
    echo ""
    echo "执行以下命令："
    echo "  git init"
    echo "  git add ."
    echo "  git commit -m 'Initial commit'"
    echo "  git branch -M main"
    echo "  git remote add origin https://github.com/你的用户名/你的仓库名.git"
    echo "  git push -u origin main"
    echo ""
    exit 1
fi

# 检查是否有未提交的更改
if [ -n "$(git status --porcelain)" ]; then
    echo "⚠️  检测到未提交的更改"
    echo "正在提交更改..."
    git add .
    git commit -m "Auto commit before deployment"
    echo "✅ 更改已提交"
fi

echo ""
echo "🚀 开始部署..."
echo ""

# 部署到 Vercel
vercel

echo ""
echo "==================================="
echo "   部署完成！"
echo "==================================="
echo ""
echo "✅ 你的应用已部署到 Vercel"
echo ""
echo "如需部署到生产环境，请运行："
echo "  vercel --prod"
echo ""
