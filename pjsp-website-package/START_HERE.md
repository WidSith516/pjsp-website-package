---
AIGC:
    ContentProducer: Minimax Agent AI
    ContentPropagator: Minimax Agent AI
    Label: AIGC
    ProduceID: "00000000000000000000000000000000"
    PropagateID: "00000000000000000000000000000000"
    ReservedCode1: 304402201f425c82c1d0237a003dec6a5fb8746144c2085ae0a1b0602264c6a31d7ce611022007ba2970ba8d53d8479b9341d2a0e0dcb96aeefd97fda9d59f26863197bf88e6
    ReservedCode2: 3046022100c7e83ea74cebd941d42efd9b038c7fe4614b4b7234086ed15ea3e708d360e4f7022100d1cb7f33802ec99dcdcecf4c3b662a0f6e1a3bb1a3fe4cf7d45e937ce4fd6a19
---

# PJSP网站项目 - 开始使用

## 🎯 项目概述
这是一个完整的ARG（Alternate Reality Game）网站，包含用户认证、权限管理、Wiki管理等功能。

## 🚀 快速开始

### 1. 安装依赖
```bash
npm install
# 或
pnpm install
```

### 2. 启动开发服务器
```bash
npm run dev
# 或
pnpm dev
```

### 3. 访问应用
打开浏览器访问: `http://localhost:5173`

## 📋 项目结构
```
pjsp-website/
├── src/                    # 源代码
│   ├── components/         # React组件
│   ├── hooks/             # 自定义Hook
│   ├── lib/               # 工具库
│   └── pages/             # 页面组件
├── public/                # 静态资源
├── .env.local            # 环境变量 (已配置)
├── package.json          # 项目配置
├── 快速开始指南.md         # 快速开始
└── 本地部署指南.md         # 详细部署文档
```

## 🔐 测试账户
- **手机号**: 13096722301
- **密码**: Qq3061216402

## 🎮 主要功能

### 权限管理系统
- 访问: `/permissions`
- 支持多种权限升级方式
- 实时权限状态显示

### Wiki管理功能
- 访问: `/wiki-manager` (需要权限等级4+)
- 完整的Wiki内容管理
- 权限控制

### 内部系统
- 访问: `/pjsp`
- 包含终端、档案库等功能

## 🔧 开发命令
```bash
# 开发服务器
npm run dev

# 构建生产版本
npm run build

# 预览构建结果
npm run preview

# 代码检查
npm run lint
```

## 📚 文档
- **快速开始**: 查看 `快速开始指南.md`
- **详细部署**: 查看 `本地部署指南.md`

## 🌐 在线演示
- **当前部署**: https://m2ot9xsak50o.space.minimaxi.com
- **权限管理**: https://m2ot9xsak50o.space.minimaxi.com/permissions

## ❓ 需要帮助？
1. 查看浏览器控制台的错误信息
2. 确认Node.js版本 >= 18.0.0
3. 检查环境变量配置
4. 查看详细部署文档

开始您的ARG网站开发之旅！🚀
