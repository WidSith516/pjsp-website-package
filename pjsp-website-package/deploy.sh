#!/bin/bash

# PJSP网站部署脚本
# 支持Vercel、Netlify和自定义服务器部署

set -e

echo "🚀 PJSP网站部署脚本"
echo "======================"

# 检查Node.js版本
if ! command -v node &> /dev/null; then
    echo "❌ Node.js未安装，请先安装Node.js >= 18.0.0"
    exit 1
fi

NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo "❌ Node.js版本过低 ($NODE_VERSION)，需要 >= 18.0.0"
    exit 1
fi

echo "✅ Node.js版本检查通过: $(node -v)"

# 检查环境变量
if [ ! -f ".env.local" ]; then
    echo "❌ 缺少.env.local文件，请检查环境变量配置"
    exit 1
fi

echo "✅ 环境变量配置检查通过"

# 选择部署目标
echo ""
echo "请选择部署目标:"
echo "1) 本地开发服务器"
echo "2) 构建生产版本"
echo "3) Vercel部署"
echo "4) Netlify部署"
echo "5) 自定义服务器"
read -p "请输入选择 (1-5): " choice

case $choice in
    1)
        echo "🔧 启动本地开发服务器..."
        
        # 检查依赖
        if [ ! -d "node_modules" ]; then
            echo "📦 安装依赖..."
            npm install
        fi
        
        echo "🚀 启动开发服务器..."
        npm run dev
        ;;
        
    2)
        echo "🔨 构建生产版本..."
        
        # 检查依赖
        if [ ! -d "node_modules" ]; then
            echo "📦 安装依赖..."
            npm install
        fi
        
        # 清理旧构建
        if [ -d "dist" ]; then
            rm -rf dist
        fi
        
        # 构建
        npm run build
        
        echo "✅ 构建完成！"
        echo "📁 构建文件位于: ./dist"
        echo "💡 预览构建结果: npm run preview"
        ;;
        
    3)
        echo "🌐 准备Vercel部署..."
        
        # 检查Vercel CLI
        if ! command -v vercel &> /dev/null; then
            echo "📦 安装Vercel CLI..."
            npm install -g vercel
        fi
        
        # 构建项目
        npm run build
        
        # 部署到Vercel
        echo "🚀 部署到Vercel..."
        vercel --prod
        
        echo "✅ 部署完成！"
        ;;
        
    4)
        echo "🌐 准备Netlify部署..."
        
        # 检查Netlify CLI
        if ! command -v netlify &> /dev/null; then
            echo "📦 安装Netlify CLI..."
            npm install -g netlify-cli
        fi
        
        # 构建项目
        npm run build
        
        # 创建重定向规则
        echo "/*    /index.html   200" > dist/_redirects
        
        # 部署到Netlify
        echo "🚀 部署到Netlify..."
        netlify deploy --prod --dir=dist
        
        echo "✅ 部署完成！"
        ;;
        
    5)
        echo "🖥️ 准备自定义服务器部署..."
        
        # 构建项目
        npm run build
        
        echo "📁 构建文件位于: ./dist"
        echo "💡 请将dist目录上传到您的Web服务器"
        echo "🔧 确保服务器支持SPA路由"
        echo ""
        echo "Nginx配置示例:"
        echo "location / {"
        echo "    try_files \$uri \$uri/ /index.html;"
        echo "}"
        ;;
        
    *)
        echo "❌ 无效选择"
        exit 1
        ;;
esac

echo ""
echo "🎉 部署流程完成！"
echo "📚 如需帮助，请查看部署文档"
