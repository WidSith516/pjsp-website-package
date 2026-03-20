# PJSP 前端页面风格与样式说明

本文档汇总当前站点的视觉风格、布局结构和关键样式定义，便于后续进行样式更改和更新时引用。

---

## 一、全局设计语言（Design System）

- **技术栈**：Tailwind CSS 自定义主题（`tailwind.config.js`）+ 全局 CSS 增强（`src/index.css`），组件内大量使用 `className` 组合 Tailwind 工具类与自定义工具类（如 `industrial-panel`）。

### 1. 颜色体系（工业科幻风）

定义于 `tailwind.config.js` 与 `index.css` 的 `:root`，主调为「工业黑 + 冷灰 + 橙色高亮」：

| 用途 | 类名 | 色值 | 说明 |
|------|------|------|------|
| 背景/面板 | `ind-black` | `#0D1117` | 全局页面背景（body 同） |
| | `ind-dark` | `#161B22` | 导航条、侧栏等深色块 |
| | `ind-mid` | `#21262D` | 面板内部背景 |
| | `ind-panel` | `#2D3748` | 部分浮层/面板背景 |
| 边框/分割 | `ind-border` | `#4A5568` | 主边框色 |
| | `ind-border-light` | `#718096` | 浅边框/高亮边框 |
| 文字 | `ind-white` | `#F7FAFC` | 主文字 |
| | `ind-gray` | `#E2E8F0` | 次级文字 |
| | `ind-muted` | `#A0AEC0` | 提示性文字 |
| 强调色 | `ind-orange` | `#DD6B20` | 主品牌/高亮（按钮、LOGO、标题高亮） |
| | `ind-green` | `#38A169` | 成功/在线状态 |
| | `ind-blue` | `#3182CE` | 信息色 |
| | `ind-red` | `#E53E3E` | 警告/错误 |

另有兼容命名：`deep-space`、`space-blue`、`aerospace-white`、`alert-orange`、`research-green`、`hud-cyan`、`warning-red` 等，与上表对应。

### 2. 字体与排版

- **tailwind.config.js** 中扩展字体族：
  - `font-mono`：JetBrains Mono 等，用于正文、按钮（终端/控制台感）。
  - `font-display`：Orbitron，用于大标题、LOGO 字样（科幻感）。
- **body** 默认使用等宽字体族（SF Mono, Cascadia Code 等）。

### 3. 动画与纹理

- **Tailwind extend.animation / keyframes**：`pulse-slow`、`industrial-pulse`、`scan`/`scan-line`、`pipe-flow`、`dial-spin`、`glow-pulse` 等。
- **index.css** 中对应 `@keyframes` 及工具类：`.animate-industrial-pulse`、`.animate-pipe-flow` 等。
- **背景纹理**：`backgroundImage` 与 CSS 变量（`grid-industrial`、`metal-texture`、`metal-hammered`、`pipe-texture`、`vent-texture` 等）用于大背景或面板，营造金属/机房感。

### 4. 自定义工具类（全局 CSS）

定义于 `src/index.css` 的 `@layer utilities`，是改样式时的核心抓手：

| 类名 | 作用 |
|------|------|
| `.text-glow-orange` | 橙色文字外发光 |
| `.neon-glow` | 通用霓虹发光文字 |
| `.industrial-panel` | 半透明金属面板 + 边框 + 背景模糊，用于卡片/弹窗 |
| `.industrial-frame` | 重边框 + 内框线的「仪器框架」感 |
| `.panel-raised` / `.metal-surface` | 带阴影、金属渐变的高亮面板 |
| `.industrial-button` | 金属渐变按钮，粗体等宽字母、全大写、hover 发光 |
| `.industrial-lighting` | 橙色边缘发光的高亮块（CTA 或选中态） |
| `.wiki-layout` | 三列布局（左导航、中内容、右栏），响应式下可变为两列/一列 |
| `.wiki-nav` / `.wiki-sidebar` | 配合 wiki-layout 的导航与侧栏 |
| `.video-container` / `.video-overlay` | 视频背景及下方渐变遮罩 |
| `.carousel-slide` | 轮播切换的透明度动画 |

---

## 二、首页（`/`，MainSite）风格与结构

**文件**：`src/pages/MainSite.tsx`

单页滚动营销首页，深色工业科幻 + 橙色点缀。

### 1. 整体布局

- 外层：`min-h-screen bg-ind-black text-ind-white`，内含 `ParticleField`、`Navigation`、`CountdownTimer`、侧边滚动指示器、各 section。
- 关键元素：顶部固定 `Navigation`、全屏粒子背景 `ParticleField`、侧边 `CountdownTimer`、左侧垂直 section 指示器（圆点 + 动效）。

### 2. Hero 区（首屏）

- 一屏高度、居中：`section#hero`，`h-screen flex items-center justify-center`。
- 背景：顶部/底橙色线条 + `vent-texture`，叠加 `bg-gradient-to-b`。
- 标题：上方小条「COMBINED SPACE AGENCY」用 `industrial-panel`；主标题 `font-display` 大字号，「PROJECT」为 `text-ind-orange text-glow-orange`，「SPACE」为 `text-ind-white`。
- CTA：主按钮橙色实体 + `industrial-lighting`（进入内部系统）；次按钮边框 + `industrial-button`（了解更多）。
- 底部有「系统管理」彩蛋按钮（prompt 输入代码进 `/admin` 或 `/admin-control`）；若有社交链接则显示 `SocialMediaBar`。

### 3. 其他 Section（About / Factions / Timeline / Permissions）

- About：工业面板 + 图标列表介绍项目。
- Factions：阵营卡片，使用 `factionColors`（蓝/红/绿/橙/灰）区分。
- Timeline：时间线展示 `displayTimeline`，灰/橙节点。
- 权限说明：简要说明等级与内部系统关系。

各区块统一使用 `bg-ind-dark`/`ind-mid` 与 `industrial-panel`/`industrial-frame` 等保持风格一致。

---

## 三、内部系统 `/pjsp` 页面（PJSPPortal）风格与结构

**文件**：`src/pages/PJSPPortal.tsx`

多面板后台/知识库界面，科幻控制台 + Wiki 风格。

### 1. 总体布局

- 顶部复用 `Navigation`。
- 主内容使用 **wiki-layout** 三栏：左侧 Wiki 导航树（`WikiNav`）、中间主内容区（仪表盘、Wiki 页、终端、Gallery 等）、右侧信息栏（`WikiSidebar`）。`wiki-layout` 在 `index.css` 中定义，含响应式（窄屏隐藏右栏、导航抽屉）。

### 2. 左侧导航（WikiNav）

- 树结构来自 `wikiNavTree`（概览、ARG 档案库、系统工具、世界观、势力阵营、地点设施、系统机制等）。
- 样式：背景 `bg-ind-dark`，边框 `border-ind-border`；选中项 `bg-ind-orange/20 text-ind-orange border-l-2 border-ind-orange`；未选中 `text-ind-gray hover:text-ind-white hover:bg-ind-mid/50`；badge（NEW/CLASSIFIED 等）为右侧小色块。顶部搜索框、底部「系统在线」+ 版本号（绿点闪动）。

### 3. 右侧侧栏（WikiSidebar）

- 背景 `bg-ind-dark`，左边框 `border-ind-border`；内含「页面信息」「热门条目」「最近更新」等块，小字号（`text-xs`/`text-sm`），信息密度高。

### 4. 中间内容区

- `Routes` 渲染仪表盘、Gallery、Terminal（ARGTerminal）、Permissions、各类 Wiki 页（DynamicWikiPage/WikiPage）等，各子页面多用 `industrial-panel`、`bg-ind-dark`、`border-ind-border` 构成卡片/仪表盘。

---

## 四、导航栏（Navigation）风格

**文件**：`src/components/Navigation.tsx`

- 固定顶栏：`fixed top-0 left-0 right-0 z-50 bg-ind-black/95 backdrop-blur-md border-b border-ind-border`。
- 左侧：Satellite 图标（橙色）+ 文案（主站 `CSA`，PJSP 内 `PJSP INTERNAL`，Wiki 管理 `WIKI MANAGER`），`font-display` 小号大写。
- 右侧：主站为「关于/阵营/时间线/内部系统」；PJSP 内为「仪表盘/档案库/终端/Wiki管理(等级≥4)/返回主站」；Wiki 管理页为「内容管理/系统管理/内部系统/返回主站」。链接样式 `text-ind-muted hover:text-ind-orange`，等宽字体。
- 最右为 `AuthButton`（登录/游客/用户下拉）。
- 移动端：Menu/X 展开折叠导航，背景 `bg-ind-dark`，条目同样橙色 hover。

---

## 五、后续改样式时可重点修改的位置

| 目标 | 建议修改位置 |
|------|--------------|
| 全局主题（颜色/字体/阴影） | `tailwind.config.js`、`src/index.css` 的 `:root` 与 `@layer utilities` |
| 通用组件（导航、按钮、面板） | `src/components/Navigation.tsx`、`AuthButton.tsx`，以及 `.industrial-button` / `.industrial-panel` 等工具类 |
| 主站首页 | `src/pages/MainSite.tsx`：Hero 标题与 CTA、各 section 布局与卡片样式 |
| PJSP 布局与主题 | `src/pages/PJSPPortal.tsx`、`index.css` 的 `.wiki-layout`；左右栏样式在 `WikiNav` / `WikiSidebar` 内 |

---

## 六、关键文件路径速查

| 用途 | 路径 |
|------|------|
| Tailwind 主题（颜色、字体、动画、纹理、阴影） | `pjsp-website-package/tailwind.config.js` |
| 全局 CSS（变量、工具类、wiki 布局、视频/轮播） | `pjsp-website-package/src/index.css` |
| 首页 | `pjsp-website-package/src/pages/MainSite.tsx` |
| 内部系统布局与导航/侧栏 | `pjsp-website-package/src/pages/PJSPPortal.tsx` |
| 顶栏导航 | `pjsp-website-package/src/components/Navigation.tsx` |
| 认证按钮（登录/游客/用户菜单） | `pjsp-website-package/src/components/AuthButton.tsx` |
