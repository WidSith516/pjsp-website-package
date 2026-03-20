---
AIGC:
    ContentProducer: Minimax Agent AI
    ContentPropagator: Minimax Agent AI
    Label: AIGC
    ProduceID: "00000000000000000000000000000000"
    PropagateID: "00000000000000000000000000000000"
    ReservedCode1: 3044022017410de68c1a65c8b03f035ce764008aeeb0bfe959f48b0c4911b1b0e32472a102200cf0849945d71bcc5766a92c323bb15bf3fc14e9caba0b5d50d47025a37b00ca
    ReservedCode2: 30440220232831e61575e532174974e852e236f5793faa1dec697aa5e932d5e49cb730b6022063e501c7d77681ca03c9060b36fa70db567a35f75adc57f33c8fa7b2868d6ce4
---

# PJSP 项目本地部署指南

## 项目概述

PJSP (Project Space) 是一个基于 React + TypeScript + Vite + Supabase 的交互式 ARG (Alternate Reality Game) 网站项目。

## 前置要求

在开始部署之前，请确保您的系统已安装以下软件：

### 必需软件

1. **Node.js** (版本 18.0.0 或更高)
   - 下载地址：https://nodejs.org/
   - 推荐安装 LTS 版本

2. **Git**
   - 下载地址：https://git-scm.com/

3. **Supabase CLI** (可选，但推荐)
   - 安装命令：`npm install -g supabase`

## 步骤 1: 克隆项目

```bash
# 克隆项目到本地
git clone <your-repository-url>
cd pjsp-website
```

## 步骤 2: 安装依赖

```bash
# 安装项目依赖
npm install

# 或者使用 pnpm (推荐)
pnpm install

# 或者使用 yarn
yarn install
```

## 步骤 3: 环境配置

### 3.1 创建环境变量文件

在项目根目录创建 `.env` 文件：

```bash
touch .env
```

### 3.2 配置 Supabase 环境变量

编辑 `.env` 文件，添加以下内容：

```env
# Supabase 配置
VITE_SUPABASE_URL=https://ftmyjwttapdbgxwyrosu.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZ0bXlqd3R0YXBkYmd4d3lyb3N1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjcxNTM1MzcsImV4cCI6MjA4MjcyOTUzN30.M5hnfGNs8J0rR2UVIGLToZLP0tDU8MevXG_aEQLOYx0

# 项目配置
VITE_PROJECT_NAME=PJSP
VITE_ENVIRONMENT=development
```

### 3.3 验证环境变量

确保环境变量文件格式正确，没有多余的空格或引号。

## 步骤 4: 数据库设置

### 4.1 使用现有 Supabase 项目

如果您使用提供的 Supabase 项目（推荐），数据库表和初始数据已经设置完成。

### 4.2 创建新的 Supabase 项目（可选）

如果您想创建自己的 Supabase 项目：

```bash
# 登录 Supabase
supabase login

# 初始化项目
supabase init

# 连接到您的项目
supabase link --project-ref <your-project-ref>

# 运行数据库迁移
supabase db push
```

## 步骤 5: 数据库表和初始数据

### 5.1 现有数据库表

项目使用以下数据库表：

- `user_permission_levels` - 用户权限级别
- `collected_clues` - 已收集的线索
- `permission_upgrade_logs` - 权限升级日志
- `page_clues` - 页面线索定义
- `arg_commands` - ARG 命令配置
- `dynamic_content` - 动态内容配置
- `clue_tracking` - 线索追踪
- `arg_terminal_config` - 终端配置
- `admin_content_controls` - 管理控制
- `wiki_pages` - Wiki 页面内容

### 5.2 初始化测试数据

数据库中已包含测试数据，包括：
- 13个测试线索（如 "1972", "PJSP-1972", "SPECTRUM-47", "MASTER_OVERRIDE"）
- 权限升级规则
- 初始 Wiki 页面内容

## 步骤 6: 启动开发服务器

```bash
# 启动开发服务器
npm run dev

# 或者使用 pnpm
pnpm dev

# 或者使用 yarn
yarn dev
```

开发服务器将在以下地址启动：
- **本地地址**: http://localhost:5173
- **网络地址**: http://[your-ip]:5173

## 步骤 7: 访问应用

打开浏览器访问：
- 主页： http://localhost:5173
- PJSP Portal： http://localhost:5173/pjsp
- 管理面板： http://localhost:5173/admin
- 控制面板： http://localhost:5173/admin-control
- 终端： http://localhost:5173/pjsp/terminal

## 功能验证

### 基础功能测试

1. **权限系统**
   - 访问任何需要权限的页面
   - 验证权限等级显示正确

2. **线索收集**
   - 在终端输入测试线索（如 "1972", "SPECTRUM-47"）
   - 验证线索收集成功
   - 检查权限升级

3. **Wiki 内容**
   - 访问不同的 Wiki 页面
   - 验证动态内容加载

4. **管理功能**
   - 访问管理面板，测试内容管理
   - 访问控制面板，测试线索和权限管理

### 权限测试

使用以下测试线索验证功能：
- `1972` - 项目成立年份
- `PJSP-1972` - 项目编号
- `SPECTRUM-47` - 实验密码
- `MASTER_OVERRIDE` - 管理员代码
- `TESSERACT` - 时空协议
- `LAB-7421` - 实验室位置

## 构建生产版本

```bash
# 构建生产版本
npm run build

# 预览构建结果
npm run preview
```

构建文件将生成在 `dist/` 目录中。

## 故障排除

### 常见问题

1. **端口被占用**
   ```bash
   # 使用不同端口启动
   npm run dev -- --port 3000
   ```

2. **Supabase 连接失败**
   - 检查 `.env` 文件中的 URL 和 API Key
   - 验证网络连接
   - 确认 Supabase 项目状态

3. **权限问题**
   - 检查用户会话是否正确建立
   - 验证数据库 RLS 策略
   - 清除浏览器存储后重试

4. **线索无法收集**
   - 检查数据库中是否存在线索数据
   - 验证终端输入逻辑
   - 查看浏览器控制台错误信息

### 调试模式

启用详细日志：
```bash
# 在 .env 文件中添加
VITE_DEBUG=true
```

### 清理和重置

```bash
# 清理依赖和缓存
rm -rf node_modules package-lock.json
npm install

# 清理构建文件
rm -rf dist/
npm run build
```

## 部署到生产环境

### Vercel 部署

1. 安装 Vercel CLI：
   ```bash
   npm i -g vercel
   ```

2. 登录并部署：
   ```bash
   vercel login
   vercel --prod
   ```

3. 设置环境变量在 Vercel 控制台中

### Netlify 部署

1. 构建项目：
   ```bash
   npm run build
   ```

2. 部署 `dist/` 目录到 Netlify

3. 在 Netlify 控制台中设置环境变量

## 技术栈

- **前端框架**: React 18 + TypeScript
- **构建工具**: Vite
- **样式**: Tailwind CSS
- **动画**: Framer Motion
- **路由**: React Router
- **后端**: Supabase (Database + Auth + Storage)
- **包管理器**: npm/pnpm/yarn

## 项目结构

```
pjsp-website/
├── src/
│   ├── components/     # React 组件
│   ├── hooks/         # 自定义 Hooks
│   ├── lib/           # 工具库和配置
│   ├── pages/         # 页面组件
│   └── styles/        # 样式文件
├── public/            # 静态资源
├── .env               # 环境变量
└── package.json       # 项目配置
```

## 许可证

本项目仅供学习和开发使用。

## 支持

如遇到问题，请检查：
1. 控制台错误信息
2. 网络连接状态
3. 环境变量配置
4. 依赖版本兼容性

---

**部署成功后，您就可以在本地环境中完整体验 PJSP 项目的所有功能了！**
