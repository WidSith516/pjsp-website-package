# PJSP 知识库：文本内容索引与文本文档位置说明

本文档以「知识库」为目录，说明 PJSP 页面下**文本内容索引所在位置**、**文本文档实际存放位置**，并为后续实现 Wiki 功能提供**入口与便捷操作指引**。

---

## 一、知识库目录（导航索引）所在位置

知识库的**树形目录结构**由前端单独维护，与具体文档内容解耦。

| 项目 | 说明 |
|------|------|
| **文件** | `src/pages/PJSPPortal.tsx` |
| **变量名** | `wikiNavTree`（约第 31–103 行） |
| **类型** | `NavNode[]`，每个节点含 `id`、`label`、`icon`、`href`、`children`、`badge` |
| **UI 展示** | 左侧栏组件 `WikiNav`，标题为「**知识库**」（约第 162 行） |

### 当前目录结构概览

- **概览** → `/pjsp`（仪表盘）
- **ARG 档案库**（子节点）
  - 项目空间历史 → `/pjsp/wiki/space-history`
  - 技术档案、人员档案、实验记录、机密档案
- **系统工具**（子节点）
  - 系统终端、档案库、权限管理
- **世界观**（子节点）
  - 历史时间线、红石起源、科技设定
- **势力阵营**（子节点）
  - 联合航天局、异变人员、失控机械、极地联盟
- **地点设施**（子节点）
  - 轨道空间站、月球基地、地面设施
- **系统机制**（子节点）
  - 三日轮回、色光仪系统、时空异常
- **档案库**、**系统终端**（单条链接）

**后续改目录**：只需在 `PJSPPortal.tsx` 中增删改 `wikiNavTree` 的节点与 `href`，并保证 `href` 与下方「文本文档位置」中的路由一致。

---

## 二、文本文档所在位置（按来源分类）

文本文档目前来自三处：**PJSP 内部静态组件**、**App 层静态包装**、**动态 API/CMS**。下表按「知识库目录条目」可访问的路径，标出对应内容所在文件与形式。

### 2.1 在 PJSP 内部（`/pjsp/*`）由组件直接写死的文档

路径前缀均为 `/pjsp`，路由在 `PJSPPortal.tsx` 的 `<Routes>` 中（约 899–930 行）。

| 知识库条目 | 访问路径 | 内容所在位置 | 内容形式 |
|------------|----------|--------------|----------|
| 概览（仪表盘） | `/pjsp` | `PJSPPortal.tsx` 内 `Dashboard()` | 组件内 JSX（状态卡片、任务简报、终端等） |
| 三日轮回 | `/pjsp/wiki/systems/loop` | `PJSPPortal.tsx` 内 `ThreeDayLoopPage()`（约 492–554 行） | 组件内 JSX 长文 |
| 联合航天局 | `/pjsp/wiki/factions/csa` | `PJSPPortal.tsx` 内 `CSAFactionPage()`（约 561–633 行） | 组件内 JSX 长文 |
| 历史时间线 / 红石起源 / 科技设定 | `/pjsp/wiki/timeline` 等 | `PJSPPortal.tsx` 内 `GenericWikiPage({ title, category })`（约 636–651 行） | 占位文案「档案加载中」「内容建设中...」 |
| 异变人员 / 失控机械 / 极地联盟 | `/pjsp/wiki/factions/mutants` 等 | 同上 `GenericWikiPage` | 同上占位 |
| 轨道空间站 / 月球基地 / 地面设施 | `/pjsp/wiki/locations/station` 等 | 同上 `GenericWikiPage` | 同上占位 |
| 色光仪系统 / 时空异常 | `/pjsp/wiki/systems/prism` 等 | 同上 `GenericWikiPage` | 同上占位 |
| 项目空间历史 / 红石 / 等（动态） | `/pjsp/wiki/space-history`、`/pjsp/wiki/blackstone` 等 | 见 2.3 节 | 由 API 拉取，`DynamicWikiPage` 渲染 |

**说明**：`ARGWikiPage`（约 732–872 行）内含 `space-history`、`technology`、`personnel`、`experiments`、`classified` 的**另一份**静态正文（带 `DynamicContent` 的 ARG 用），但当前路由表并未指向 `ARGWikiPage`，上述 5 个 path 实际由 `DynamicWikiPage` 或静态页占用。若要用 `ARGWikiPage` 的正文，需在 `PJSPPortal.tsx` 的 `<Routes>` 里改为渲染 `ARGWikiPage` 并传入对应 `pageId`。

### 2.2 在 App 层（`/wiki/:pageId`）的静态包装文档

这些路径在**根路由**中注册，不走 `/pjsp`，由 `App.tsx` 的 `WikiPageWrapper` 渲染。

| 知识库相关 pageId | 访问路径示例 | 内容所在位置 | 内容形式 |
|-------------------|--------------|--------------|----------|
| space-history, technology, personnel, experiments, classified | `/wiki/space-history` 等 | `App.tsx` 内 `WikiPageWrapper`（约 113–219 行） | `getPageInfo(pageId)` 提供元信息；正文在 `WikiPage` 的 children 中按 `pageId` 分支写死的 JSX |

**说明**：`/wiki/:pageId` 与 `/pjsp/wiki/...` 是两套路由。知识库左侧点进去的链接都是 `/pjsp/wiki/...`，因此**实际生效的文档**以 2.1 和 2.3 为主；`App.tsx` 的 `WikiPageWrapper` 更适合作为「独立入口」或后续统一迁移时的参考。

### 2.3 由 API/CMS 拉取的动态文档

| 知识库条目 | 访问路径 | 内容所在位置 | 内容形式 |
|------------|----------|--------------|----------|
| 项目空间历史（动态） | `/pjsp/wiki/space-history` | 后端 API `GET /wiki/pages/space-history` | `DynamicWikiPage` 用 `api.get(\`/wiki/pages/${pageId}\`)` 取数，渲染 `wikiPage.content`（Markdown） |
| 红石起源（动态） | `/pjsp/wiki/blackstone` | 同上 `GET /wiki/pages/blackstone` | 同上 |
| （其他可由后端提供的页面） | `/pjsp/wiki/<pageId>` | 后端 API `GET /wiki/pages/<pageId>` | 同上；需在 `PJSPPortal.tsx` 的 `<Routes>` 中为对应 path 配置 `<DynamicWikiPage pageId="..." />` |

**相关前端文件**：

- **渲染组件**：`src/components/DynamicWikiPage.tsx`（按 `pageId` 拉取单页，展示 title、subtitle、classification、breadcrumbs、content）。
- **管理端列表/CRUD**：`src/components/WikiManager.tsx`（`api.get('/wiki/pages')`、post/put/delete），需权限等级 4+，入口为 Wiki 管理页。
- **管理端树形/页面**：`src/pages/AdminControlPanel.tsx` 使用 `DocumentTree` 与 `wiki_pages`（Supabase），与 `WikiManager` 可能对应同一批或不同数据源，需根据后端统一确认。

**文本文档的「后端」位置**：当前前端假设存在 REST API `/wiki/pages` 与 `/wiki/pages/:id`（或等价后端）；若使用 Supabase，则可能对应表 `wiki_pages`（见 AdminControlPanel 中的 `from('wiki_pages')`）。具体表结构需看后端或 Supabase schema。

---

## 三、知识库目录与文档的对应关系速查表

| 左侧知识库显示名 | href（在 wikiNavTree 中） | 实际内容来源 |
|------------------|---------------------------|--------------|
| 概览 | `/pjsp` | PJSPPortal `Dashboard` |
| 项目空间历史 | `/pjsp/wiki/space-history` | DynamicWikiPage（API） 或 静态（App.tsx / ARGWikiPage 若改路由） |
| 技术档案 | `/pjsp/wiki/technology` | 当前未在 PJSP 的 Routes 中单独配置，可能 404；静态在 App.tsx |
| 人员档案 | `/pjsp/wiki/personnel` | 同上 |
| 实验记录 | `/pjsp/wiki/experiments` | 同上 |
| 机密档案 | `/pjsp/wiki/classified` | 同上 |
| 系统终端 | `/pjsp/terminal` | PJSPPortal `TerminalPage` |
| 档案库 | `/pjsp/gallery` | PJSPPortal `GalleryPage` |
| 权限管理 | `/pjsp/permissions` | PJSPPortal `PermissionsPage` |
| 历史时间线 | `/pjsp/wiki/timeline` | GenericWikiPage（占位） |
| 红石起源 | `/pjsp/wiki/blackstone` | DynamicWikiPage（API） 或 GenericWikiPage（占位，路由顺序靠前则被覆盖） |
| 科技设定 | `/pjsp/wiki/tech` | GenericWikiPage |
| 联合航天局 | `/pjsp/wiki/factions/csa` | CSAFactionPage（静态） |
| 异变人员 / 失控机械 / 极地联盟 | `/pjsp/wiki/factions/mutants` 等 | GenericWikiPage |
| 轨道空间站 / 月球基地 / 地面设施 | `/pjsp/wiki/locations/station` 等 | GenericWikiPage |
| 三日轮回 | `/pjsp/wiki/systems/loop` | ThreeDayLoopPage（静态） |
| 色光仪系统 / 时空异常 | `/pjsp/wiki/systems/prism` 等 | GenericWikiPage |

---

## 四、为实现 Wiki 功能提供的入口与便捷操作指引

### 4.1 修改「知识库」目录（增删改条目）

- **文件**：`src/pages/PJSPPortal.tsx`
- **位置**：`wikiNavTree` 数组（约 31–103 行）
- **操作**：  
  - 新增：在对应父节点的 `children` 中增加 `{ id, label, href: '/pjsp/wiki/...', badge? }`，或顶层增加一项。  
  - 修改名称/链接：改该节点的 `label`、`href`。  
  - 删除：从 `wikiNavTree` 或对应 `children` 中移除该项。
- **注意**：新增或改动的 `href` 需在下方 4.2 中配置路由与内容，否则会 404 或空白。

### 4.2 为知识库条目挂上「文本文档」（三种方式任选或混用）

1. **继续用静态组件（不改后端）**  
   - 在 `PJSPPortal.tsx` 内新增一个类似 `ThreeDayLoopPage` 的组件，写死标题与正文 JSX。  
   - 在 `<Routes>` 中增加：  
     `<Route path="/wiki/xxx/yyy" element={<YourNewWikiPage />} />`  
   - 确保 `wikiNavTree` 中有一条 `href="/pjsp/wiki/xxx/yyy"`。

2. **用占位页，后续再接 CMS**  
   - 在 `<Routes>` 中为 path 配置：  
     `<Route path="/wiki/xxx/yyy" element={<GenericWikiPage title="显示名" category="分类名" />} />`  
   - 左侧目录已有对应项即可；正文暂时是「档案加载中」等占位，之后可改为 `DynamicWikiPage` 或自定义组件。

3. **用动态 Wiki（后端 / CMS 已提供接口）**  
   - 后端提供 `GET /wiki/pages/:pageId`，返回 `{ page_id, page_url, title, subtitle, content, classification, breadcrumbs, ... }`。  
   - 在 `PJSPPortal.tsx` 的 `<Routes>` 中：  
     `<Route path="/wiki/xxx/yyy" element={<DynamicWikiPage pageId="后端约定的 id" fallbackUrl="/pjsp" />} />`  
   - 左侧 `wikiNavTree` 的 `href` 指向该 path；正文由 `DynamicWikiPage` 从 API 拉取并渲染（含 Markdown）。

### 4.3 集中管理「可编辑」文本文档（列表与 CRUD）

- **入口**：需要权限等级 4+ 的 **Wiki 管理** 页面（导航中「Wiki管理」或 `/wiki-manager`）。
- **组件**：`src/components/WikiManager.tsx`  
  - 调用 `api.get('/wiki/pages')` 获取列表，按 `page_id` 等展示；  
  - 新建/编辑/删除调用 `api.post/put/delete`，对应后端或 Supabase。
- **若使用 Supabase 表 `wiki_pages`**：  
  - `src/pages/AdminControlPanel.tsx` 中的 `DocumentTree` 与表单也会对 `wiki_pages` 做增删改查，可与 WikiManager 共用同一数据源，避免两套内容。

### 4.4 右侧栏「热门条目」等快捷入口

- **文件**：`src/pages/PJSPPortal.tsx`
- **位置**：`WikiSidebar` 组件内，`quickLinks` 等数组（约 198–210 行）。
- **操作**：修改 `quickLinks`、`recentUpdates` 的 `label`、`href`，使其指向知识库中已有 path，即可在右侧提供快捷入口，便于对常用 Wiki 页面做便捷操作。

---

## 五、关键文件路径汇总（便于引用）

| 用途 | 文件路径 |
|------|----------|
| 知识库目录索引（树形结构） | `src/pages/PJSPPortal.tsx`（`wikiNavTree`、`WikiNav`） |
| 左侧栏「知识库」标题 | `src/pages/PJSPPortal.tsx`（WikiNav 内，约 162 行） |
| 静态 Wiki 正文（三日轮回、CSA、仪表盘等） | `src/pages/PJSPPortal.tsx`（Dashboard、ThreeDayLoopPage、CSAFactionPage、GenericWikiPage、ARGWikiPage） |
| 根路由下静态 Wiki 包装（5 个 pageId） | `src/App.tsx`（WikiPageWrapper、getPageInfo、WikiPage children） |
| 动态 Wiki 单页渲染（API 拉取正文） | `src/components/DynamicWikiPage.tsx` |
| Wiki 列表与 CRUD 管理 UI | `src/components/WikiManager.tsx` |
| 控制台文档树与 wiki_pages | `src/pages/AdminControlPanel.tsx`、`src/components/DocumentTree.tsx` |
| PJSP 内所有 Wiki 路由配置 | `src/pages/PJSPPortal.tsx`（`<Routes>` 约 899–930 行） |
| 根路由 Wiki 路径 | `src/App.tsx`（`<Route path="/wiki/:pageId" ...>`） |

---

按上述「目录 → 文档位置 → 入口与操作」对照修改，即可在保持知识库为唯一目录的前提下，确定文本文档所在位置，并为后续 Wiki 功能实现和页面便捷操作提供清晰入口。
