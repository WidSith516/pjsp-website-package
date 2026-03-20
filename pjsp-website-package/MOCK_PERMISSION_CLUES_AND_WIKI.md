游客 Mock 权限 / 线索系统 与 Wiki 扩展设计
1. 设计目标
为游客提供完整体验
在完全离线的开发环境下，游客模式可以正常体验：
线索的加载、收集与进度展示；
权限等级的升级与解锁效果；
Wiki 页面查看与新页面创建。
与真实后端解耦但接口兼容
保持现有 usePermission、ClueManager、ClueCollector、WikiManager 的接口不变：
开发模式下使用 Mock 数据短路 Supabase 与 HTTP 请求；
将来接上后端只需关闭 Mock 开关，无需大改前端结构。
为“社区 Wiki / ARG 编辑器”打基础
明确 Wiki 内容的数据结构、版本模型与前端入口，方便日后扩展版本、审核、评论等“社区生成内容”能力。
2. 全局 Mock 开关与环境约定
2.1 Mock 开关工具
建议新增：src/lib/env.ts：
export const isMockEnabled =
  import.meta.env.VITE_APP_ENV === 'development' ||
  import.meta.env.DEV === true ||
  import.meta.env.VITE_USE_API_MOCK === 'true'
export const isMockEnabled =  import.meta.env.VITE_APP_ENV === 'development' ||  import.meta.env.DEV === true ||  import.meta.env.VITE_USE_API_MOCK === 'true'
所有需要区分 Mock/真实后端的模块统一从这里导入：
src/lib/api.ts
src/hooks/usePermission.tsx
src/components/ClueManager.tsx
src/components/ClueCollector.tsx
其他后续需要 Mock 的模块
2.2 环境变量建议
VITE_APP_ENV=development：标记当前为开发环境。
VITE_USE_API_MOCK=true（可选）：即使不是 dev 也强制使用 Mock 数据。
3. usePermission：权限与线索的 Mock 状态（游客可用）
文件：src/hooks/usePermission.tsx
3.1 状态拆分设计
原有核心状态：
sessionId: string：从 sessionStorage('pjsp_session') 获取；
userLevel: number
collectedClues: string[]
totalClues: number
新增 Mock 专用状态（仅在 Mock 模式下使用）：
const [mockUserLevel, setMockUserLevel] = useState(1)
const [mockCollectedClues, setMockCollectedClues] = useState<string[]>([])
const [mockTotalClues, setMockTotalClues] = useState(20) // 可根据默认线索数调整
const [mockUserLevel, setMockUserLevel] = useState(1)const [mockCollectedClues, setMockCollectedClues] = useState<string[]>([])const [mockTotalClues, setMockTotalClues] = useState(20) // 可根据默认线索数调整
对外仍只暴露：
userLevel: number
collectedClues: string[]
totalClues: number
refreshPermission(): Promise<void>
upgradePermission(newLevel: number, cluesUsed: string[]): Promise<boolean>
addClue(clueId: string): Promise<boolean>
checkPermission(requiredLevel: number): boolean
getLevelInfo(): { name: string; description: string; accessText: string }
userLevel: numbercollectedClues: string[]totalClues: numberrefreshPermission(): Promise<void>upgradePermission(newLevel: number, cluesUsed: string[]): Promise<boolean>addClue(clueId: string): Promise<boolean>checkPermission(requiredLevel: number): booleangetLevelInfo(): { name: string; description: string; accessText: string }
内部依据 isMockEnabled 决定使用 mock* 还是真实后端状态。
3.2 refreshPermission（Mock 下行为）
伪代码逻辑：
const refreshPermission = useCallback(async () => {
  try {
    if (isMockEnabled) {
      setUserLevel(mockUserLevel)
      setCollectedClues(mockCollectedClues)
      setTotalClues(mockTotalClues)
      return
    }

    // === 真实模式：保留当前 Supabase 查询逻辑 ===
    // 1) user_permission_levels -> userLevel
    // 2) collected_clues -> collectedClues
    // 3) page_clues -> totalClues（count）
  } catch (e) {
    console.error('Error in refreshPermission:', e)
  }
}, [sessionId, mockUserLevel, mockCollectedClues, mockTotalClues])
const refreshPermission = useCallback(async () => {  try {    if (isMockEnabled) {      setUserLevel(mockUserLevel)      setCollectedClues(mockCollectedClues)      setTotalClues(mockTotalClues)      return    }    // === 真实模式：保留当前 Supabase 查询逻辑 ===    // 1) user_permission_levels -> userLevel    // 2) collected_clues -> collectedClues    // 3) page_clues -> totalClues（count）  } catch (e) {    console.error('Error in refreshPermission:', e)  }}, [sessionId, mockUserLevel, mockCollectedClues, mockTotalClues])
3.3 upgradePermission（Mock 下行为）
伪代码逻辑：
const upgradePermission = async (newLevel: number, cluesUsed: string[]): Promise<boolean> => {
  try {
    if (isMockEnabled) {
      if (newLevel <= mockUserLevel) return false

      setMockUserLevel(newLevel)
      setUserLevel(newLevel)

      // 可选：记录升级日志到本地数组，未来用于显示“升级历史”
      // mockUpgradeLogs.push({ sessionId, old: mockUserLevel, new: newLevel, cluesUsed, at: new Date().toISOString() })

      return true
    }

    // === 真实模式：保留当前 Supabase 写日志 + 更新 user_permission_levels 的逻辑 ===
  } catch (e) {
    console.error('Permission upgrade failed:', e)
    return false
  }
}
const upgradePermission = async (newLevel: number, cluesUsed: string[]): Promise<boolean> => {  try {    if (isMockEnabled) {      if (newLevel <= mockUserLevel) return false      setMockUserLevel(newLevel)      setUserLevel(newLevel)      // 可选：记录升级日志到本地数组，未来用于显示“升级历史”      // mockUpgradeLogs.push({ sessionId, old: mockUserLevel, new: newLevel, cluesUsed, at: new Date().toISOString() })      return true    }    // === 真实模式：保留当前 Supabase 写日志 + 更新 user_permission_levels 的逻辑 ===  } catch (e) {    console.error('Permission upgrade failed:', e)    return false  }}
3.4 addClue（Mock 下行为）
伪代码逻辑：
const addClue = async (clueId: string): Promise<boolean> => {
  try {
    if (collectedClues.includes(clueId)) return false

    if (isMockEnabled) {
      setMockCollectedClues(prev => prev.includes(clueId) ? prev : [...prev, clueId])
      setCollectedClues(prev => prev.includes(clueId) ? prev : [...prev, clueId])
      return true
    }

    // === 真实模式：保留 Supabase 插入 collected_clues 的逻辑 ===
  } catch (e) {
    console.error('Error adding clue:', e)
    return false
  }
}
const addClue = async (clueId: string): Promise<boolean> => {  try {    if (collectedClues.includes(clueId)) return false    if (isMockEnabled) {      setMockCollectedClues(prev => prev.includes(clueId) ? prev : [...prev, clueId])      setCollectedClues(prev => prev.includes(clueId) ? prev : [...prev, clueId])      return true    }    // === 真实模式：保留 Supabase 插入 collected_clues 的逻辑 ===  } catch (e) {    console.error('Error adding clue:', e)    return false  }}
3.5 游客模式的策略
useAuth 提供的 guestMode: boolean 用于区分游客；
建议逻辑：
若 guestMode && isMockEnabled → 始终走 Mock 分支；
若后续希望对登录用户禁用 Mock，则以 !isMockEnabled 控制真实分支。
4. ClueManager / useClueManager 的 Mock 扩展
文件：src/components/ClueManager.tsx
4.1 Mock 数据容器设计
在模块顶部增加：
const mockClues: Clue[] = [
  // 1) 复用现有 getTestClues() 中的测试线索
  // 2) 为常见页面（如 "/", "/pjsp/wiki/systems/loop", "/pjsp/wiki/factions/csa"）添加额外线索
]

const mockCollectedBySession: Record<string, string[]> = {}
const mockClues: Clue[] = [  // 1) 复用现有 getTestClues() 中的测试线索  // 2) 为常见页面（如 "/", "/pjsp/wiki/systems/loop", "/pjsp/wiki/factions/csa"）添加额外线索]const mockCollectedBySession: Record<string, string[]> = {}
mockClues 是「后端 clue_tracking/page_clues」的前端镜像；
mockCollectedBySession[sessionId] 保存该 Session 已收集的 clue_index 列表。
4.2 Mock 下方法行为
getAvailableClues
static async getAvailableClues(): Promise<Clue[]> {
  if (isMockEnabled) {
    return mockClues.filter(c => !c.is_unlocked)
  }

  // === 真实模式：保留 Supabase 查询 clue_tracking 的逻辑 ===
}
static async getAvailableClues(): Promise<Clue[]> {  if (isMockEnabled) {    return mockClues.filter(c => !c.is_unlocked)  }  // === 真实模式：保留 Supabase 查询 clue_tracking 的逻辑 ===}
getUserCollectedClues
static async getUserCollectedClues(sessionId: string): Promise<string[]> {
  if (isMockEnabled) {
    return mockCollectedBySession[sessionId] || []
  }

  // === 真实模式：保留 Supabase 查询 collected_clues 的逻辑 ===
}
static async getUserCollectedClues(sessionId: string): Promise<string[]> {  if (isMockEnabled) {    return mockCollectedBySession[sessionId] || []  }  // === 真实模式：保留 Supabase 查询 collected_clues 的逻辑 ===}
collectClue
static async collectClue(sessionId: string, clueIndex: string): Promise<boolean> {
  const collected = await this.getUserCollectedClues(sessionId)
  if (collected.includes(clueIndex)) return false

  if (isMockEnabled) {
    const list = mockCollectedBySession[sessionId] || []
    mockCollectedBySession[sessionId] = [...list, clueIndex]

    mockClues.forEach(c => {
      if (c.clue_index === clueIndex) {
        c.is_unlocked = true
        c.unlocked_at = new Date().toISOString()
        c.session_id = sessionId
      }
    })

    return true
  }

  // === 真实模式：保留 Supabase 插入/更新逻辑 ===
}
static async collectClue(sessionId: string, clueIndex: string): Promise<boolean> {  const collected = await this.getUserCollectedClues(sessionId)  if (collected.includes(clueIndex)) return false  if (isMockEnabled) {    const list = mockCollectedBySession[sessionId] || []    mockCollectedBySession[sessionId] = [...list, clueIndex]    mockClues.forEach(c => {      if (c.clue_index === clueIndex) {        c.is_unlocked = true        c.unlocked_at = new Date().toISOString()        c.session_id = sessionId      }    })    return true  }  // === 真实模式：保留 Supabase 插入/更新逻辑 ===}
其他方法（getClueByIndex / getCluesBySession）
Mock 模式下只需在 mockClues 和 mockCollectedBySession 上筛选；
真实模式继续使用 Supabase 查询。
4.3 useClueManager 的适配
useClueManager(sessionId) 只要继续调用 ClueManager.getAvailableClues() 和 getUserCollectedClues(sessionId)，就会自然切换到 Mock 或真实模式，无需额外改动。
5. ClueCollector 的 Mock 分支
文件：src/components/ClueCollector.tsx
5.1 page_clues 查询短路
当前逻辑大致为：
调用 supabase.from('page_clues')...；
失败则回退到 getDefaultClues(pageUrl)。
建议改造为：
const loadPageClues = async () => {
  try {
    if (isMockEnabled) {
      setPageClues(getDefaultClues(pageUrl))
      return
    }

    const { data, error } = await supabase
      .from('page_clues')
      .select('*')
      .eq('page_id', pageId)
      .eq('is_collectible', true)

    if (error) throw error

    if (data) {
      const cluesWithCollectedStatus = data.map(clue => ({
        ...clue,
        isCollected: collectedClues.includes(clue.id)
      }))
      setPageClues(cluesWithCollectedStatus)
    }
  } catch (error) {
    console.error('加载页面线索失败:', error)
    setPageClues(getDefaultClues(pageUrl))
  }
}
const loadPageClues = async () => {  try {    if (isMockEnabled) {      setPageClues(getDefaultClues(pageUrl))      return    }    const { data, error } = await supabase      .from('page_clues')      .select('*')      .eq('page_id', pageId)      .eq('is_collectible', true)    if (error) throw error    if (data) {      const cluesWithCollectedStatus = data.map(clue => ({        ...clue,        isCollected: collectedClues.includes(clue.id)      }))      setPageClues(cluesWithCollectedStatus)    }  } catch (error) {    console.error('加载页面线索失败:', error)    setPageClues(getDefaultClues(pageUrl))  }}
5.2 线索收集日志在 Mock 下仅输出
在 handleClueClick 末尾有：
await supabase.from('clue_collection_logs').insert({
  session_id: 'default',
  clue_id: clue.id,
  page_url: pageUrl,
  collection_method: 'manual_click'
})
await supabase.from('clue_collection_logs').insert({  session_id: 'default',  clue_id: clue.id,  page_url: pageUrl,  collection_method: 'manual_click'})
改为：
if (!isMockEnabled) {
  await supabase.from('clue_collection_logs').insert({
    session_id: 'default',
    clue_id: clue.id,
    page_url: pageUrl,
    collection_method: 'manual_click'
  })
} else {
  console.log('Mock clue_collection_logs.insert', {
    session_id: 'default',
    clue_id: clue.id,
    page_url: pageUrl,
    collection_method: 'manual_click'
  })
}
if (!isMockEnabled) {  await supabase.from('clue_collection_logs').insert({    session_id: 'default',    clue_id: clue.id,    page_url: pageUrl,    collection_method: 'manual_click'  })} else {  console.log('Mock clue_collection_logs.insert', {    session_id: 'default',    clue_id: clue.id,    page_url: pageUrl,    collection_method: 'manual_click'  })}
6. Wiki 界面：Wiki 管理 / 新增页面入口
6.1 知识库左侧导航（wikiNavTree）
文件：src/pages/PJSPPortal.tsx
在 wikiNavTree 中的「系统工具」节点增加一条指向 Wiki 管理的入口，例如：
{
  id: 'tools',
  label: '系统工具',
  icon: Terminal,
  children: [
    { id: 'terminal', label: '系统终端', href: '/pjsp/terminal', badge: 'ARG' },
    { id: 'gallery', label: '档案库', href: '/pjsp/gallery' },
    { id: 'permissions', label: '权限管理', href: '/pjsp/permissions' },
    { id: 'wiki-manager', label: 'Wiki 管理', href: '/wiki-manager' }, // 新入口
  ]
},
{  id: 'tools',  label: '系统工具',  icon: Terminal,  children: [    { id: 'terminal', label: '系统终端', href: '/pjsp/terminal', badge: 'ARG' },    { id: 'gallery', label: '档案库', href: '/pjsp/gallery' },    { id: 'permissions', label: '权限管理', href: '/pjsp/permissions' },    { id: 'wiki-manager', label: 'Wiki 管理', href: '/wiki-manager' }, // 新入口  ]},
> 注意：/wiki-manager 的路由在 App.tsx 中已存在，对应 WikiManagerPage。
6.2 WikiSidebar 中的快速管理入口
在 PJSPPortal.tsx 内的 WikiSidebar 组件中，在「热门条目」或「最近更新」下面增加：
<div className="p-4 border-t border-ind-border">
  <h3 className="font-display text-ind-orange text-sm font-bold mb-2">
    管理
  </h3>
  <Link
    to="/wiki-manager"
    className="flex items中心 gap-2 px-2 py-1.5 text-xs text-ind-gray hover:text-ind-orange hover:bg-ind-mid/50 rounded-sm transition-colors"
  >
    <FileText className="w-3 h-3" />
    <span>在 Wiki 管理中新增页面</span>
  </Link>
</div>
<div className="p-4 border-t border-ind-border">  <h3 className="font-display text-ind-orange text-sm font-bold mb-2">    管理  </h3>  <Link    to="/wiki-manager"    className="flex items中心 gap-2 px-2 py-1.5 text-xs text-ind-gray hover:text-ind-orange hover:bg-ind-mid/50 rounded-sm transition-colors"  >    <FileText className="w-3 h-3" />    <span>在 Wiki 管理中新增页面</span>  </Link></div>
如需控制权限，可结合 usePermission/useAuth 判断 userLevel 或 guestMode 再决定是否渲染。
7. WikiManager 的“新增页面”体验优化
文件：src/components/WikiManager.tsx
7.1 顶栏按钮 + 滚动到表单
在界面最上方（标题行）添加主按钮：
const createFormRef = useRef<HTMLDivElement | null>(null)

const scrollToCreateForm = () => {
  createFormRef.current?.scrollIntoView({ behavior: 'smooth' })
}

...

<div className="flex items-center justify-between mb-4">
  <h1 className="text-2xl font-bold text-ind-white">Wiki 管理</h1>
  <button
    type="button"
    onClick={scrollToCreateForm}
    className="px-4 py-2 bg-ind-orange text-ind-black rounded-sm hover:bg-ind-orange/80 text-sm font-mono"
  >
    新增 Wiki 页面
  </button>
</div>
const createFormRef = useRef<HTMLDivElement | null>(null)const scrollToCreateForm = () => {  createFormRef.current?.scrollIntoView({ behavior: 'smooth' })}...<div className="flex items-center justify-between mb-4">  <h1 className="text-2xl font-bold text-ind-white">Wiki 管理</h1>  <button    type="button"    onClick={scrollToCreateForm}    className="px-4 py-2 bg-ind-orange text-ind-black rounded-sm hover:bg-ind-orange/80 text-sm font-mono"  >    新增 Wiki 页面  </button></div>
在新建页面表单外围容器加上 ref={createFormRef}，使按钮能滚动定位到表单。
7.2 与 API Mock 的配合
新建页面：api.post('/wiki/pages', body)
Mock 模式下会改写 mockWikiPages 并返回创建结果；
真实模式下交给后端持久化。
更新、删除同理：api.put('/wiki/pages/:id')、api.delete('/wiki/pages/:id')。
这样：
在 Mock 模式下即可完整体验“新增/编辑/删除 Wiki 页面”的操作；
接上真实后端之后无须修改 UI，只需关闭 Mock。
8. 面向社区 Wiki / ARG 的扩展方向（概要）
8.1 后端数据模型（概念）
wiki_pages：当前生效页面（线上版本）
wiki_page_versions：页面的所有版本（含 markdown 正文、作者、状态）
wiki_page_comments：评论/讨论
wiki_page_tags + wiki_tags：标签与分类体系
wiki_page_permissions：细粒度访问控制（按权限等级、阵营、用户组等）
8.2 前端工作流想象
普通玩家/游客：
浏览 Wiki，收集线索，触发权限升级；
贡献者：
通过前端编辑器创建/修改页面 → 生成 wiki_page_versions 草稿；
管理员：
在 WikiManager 或 AdminControlPanel 中审核草稿；
选择某个版本标记为 published，同步内容到 wiki_pages。
Mock 模式可以先用前端内存结构模拟这些流程，将来接后端时平滑切换。
9. 关系示意图（Mermaid）
9.1 权限 / 线索 / Wiki 的关系

```mermaid
flowchart LR
  user[游客/已登录用户] --> terminal[ARGTerminal 终端界面]
  user --> pjspPortal[PJSPPortal 仪表盘/知识库入口]

  terminal --> clueCollector[ClueCollector 线索采集组件]
  pjspPortal --> wikiNav[WikiNav/WikiSidebar 知识库导航与侧栏]
  pjspPortal --> permissionsPage[PermissionsPage 权限管理页]
  pjspPortal --> galleryPage[GalleryPage 档案库]

  clueCollector --> usePermission[usePermission 钩子]
  clueCollector --> clueManager[ClueManager 线索管理类]

  usePermission -->|读取/刷新| permissionState[权限/线索状态]
  clueManager -->|读写| permissionState

  permissionState -->|检查权限| routeGuard[路由守卫/组件级访问控制]
  routeGuard --> wikiView[Wiki 页面查看 (DynamicWikiPage/静态 Wiki)]
  routeGuard --> wikiManagerPage[WikiManager 页面 (/wiki-manager)]
  routeGuard --> adminPanel[AdminControlPanel 管理控制台]

  wikiNav -->|跳转| wikiView
  wikiNav -->|跳转| wikiManagerPage

  wikiManagerPage --> apiClient[api 客户端]
  wikiView --> apiClient
  apiClient -->|GET/POST/PUT/DELETE| backend[Supabase/后端 API]
```

> 说明：
> - 从左到右表示用户→前端路由与组件→状态/数据层→后端的链路。
> - `permissionState` 抽象自 `usePermission` 中维护的 `userLevel`、`collectedClues`、`totalClues` 等状态；Mock/真实模式都汇总到这一层。
> - 新增模块（例如新的 Wiki 页面、终端命令、管理工具）时，应在本图中补充对应节点，并标注它依赖的权限与数据来源。

9.2 模块依赖视图（前端内部）

```mermaid
flowchart TD
  subgraph hooks[Hooks]
    usePermissionHook[usePermission]
  end

  subgraph components[Components]
    clueManagerClass[ClueManager]
    clueCollectorComp[ClueCollector]
    dynamicWikiPageComp[DynamicWikiPage]
    wikiManagerComp[WikiManager]
    permissionsPageComp[PermissionsPage]
    pjspPortalPage[PJSPPortal]
    adminControlPanelPage[AdminControlPanel]
  end

  subgraph libs[Lib / API]
    apiClientLib[lib/api.ts]
    envLib[lib/env.ts (isMockEnabled)]
  end

  envLib --> usePermissionHook
  envLib --> clueManagerClass
  envLib --> clueCollectorComp
  envLib --> apiClientLib

  clueManagerClass --> usePermissionHook
  clueCollectorComp --> usePermissionHook
  clueCollectorComp --> clueManagerClass

  permissionsPageComp --> usePermissionHook
  pjspPortalPage --> permissionsPageComp
  pjspPortalPage --> dynamicWikiPageComp
  pjspPortalPage --> wikiManagerComp

  wikiManagerComp --> apiClientLib
  dynamicWikiPageComp --> apiClientLib
  adminControlPanelPage --> apiClientLib
```

> 说明：
> - `envLib` 中的 `isMockEnabled` 是 Mock 与真实后端的统一开关；所有需要区分 Mock/真实的模块都应依赖它，而不是自行判断环境。
> - Hooks 与组件之间的箭头表示“调用/使用关系”，Lib 层为横向依赖；调整架构或引入新 Hook 时，请同步维护本图。

10. 开发迭代路线（功能级）

10.1 阶段一：游客 Mock 体验闭环

目标：在完全离线、无后端的情况下，游客进入 `/pjsp` 即可完成「线索收集 → 权限升级 → Wiki 浏览 → 进入 Wiki 管理界面」的完整体验。

- **Mock 基础设施落地**
  - 在 `src/lib/env.ts` 中实现并导出 `isMockEnabled`，支持通过 `VITE_APP_ENV`、`VITE_USE_API_MOCK` 控制 Mock。
  - 在 `usePermission`、`ClueManager`、`ClueCollector`、`api` 等模块中统一引用 `isMockEnabled`，短路 Supabase/真实 HTTP 请求。
- **权限与线索 Mock 行为**
  - 按本文件第 3 节的伪代码实现 `usePermission` 中的 `mockUserLevel`、`mockCollectedClues`、`mockTotalClues` 及对应的 `refreshPermission`、`upgradePermission`、`addClue` Mock 分支。
  - 在 `ClueManager` 中实现 `mockClues` 与 `mockCollectedBySession` 的容器，并为 `getAvailableClues`、`getUserCollectedClues`、`collectClue` 补齐 Mock 逻辑。
  - 在 `ClueCollector` 的 `loadPageClues` 与线索点击日志处接入 `isMockEnabled` 分支，实现「Mock 下仅本地状态更新 + `console.log` 输出」。
- **游客入口与 Wiki 导航打通**
  - 在 `PJSPPortal` 的 `wikiNavTree` 中确认 Wiki 相关节点（如 `/pjsp/wiki/space-history` 等）存在且可点击。
  - 在 `WikiSidebar` 与门户页面中增加或确认到 `/wiki-manager` 的「Wiki 管理」入口（参见第 6 节方案）。
  - 保证 Mock 模式下，Wiki 页面内容可通过静态组件或前端内存结构正常展示，不依赖真实 API。

10.2 阶段二：与真实后端 / Supabase 对齐

目标：在不破坏 Mock 闭环的前提下，打通 Supabase/后端数据流，让线上环境使用真实持久化数据。

- **权限体系与路由守卫**
  - 以 `功能-权限等级地图.md` 中的权限等级与模块映射为基准，梳理前端现有路由及页面对 `userLevel` 的需求。
  - 在路由与关键页面组件中实现统一的权限检查（基于 `usePermission.checkPermission` 或等价函数），并在文档中记录校验规则。
  - 明确游客/登录用户在真实环境下是否允许启用 Mock 分支，并在 `isMockEnabled` 条件中体现策略。
- **Wiki 文本内容与 API 对齐**
  - 对照 `WIKI_INDEX_AND_CONTENT.md` 中的目录与路径，对 `DynamicWikiPage` 所调用的 `GET /wiki/pages/:pageId` 返回结构做字段核对（如 `page_id`、`title`、`subtitle`、`classification`、`breadcrumbs`、`content` 等）。
  - 在 `WikiManager` 与 `AdminControlPanel` 中梳理对 `wiki_pages`（及相关版本/评论表）的字段使用，形成「字段最低需求表」和「必要接口清单」（例如：`GET /wiki/pages`、`POST /wiki/pages`、`PUT /wiki/pages/:id`、`DELETE /wiki/pages/:id`）。
- **Mock 数据结构与真实表结构映射**
  - 为 `mockClues`、`mockCollectedBySession`、`mockWikiPages` 在文档中补充与 Supabase 表（如 `page_clues`、`collected_clues`、`wiki_pages`）的字段映射说明。
  - 约定 Mock 数据字段命名与后端返回字段尽量保持一致，以减少切换时的适配层工作量。

10.3 阶段三：社区 Wiki / ARG 扩展

目标：在已有 Wiki CRUD 与权限体系基础上，逐步引入版本管理、评论、标签与更细粒度访问控制，支持「社区参与编辑」的玩法。

- **版本与审核流程（中优先级）**
  - 以第 8.1 节中的 `wiki_page_versions` 概念模型为蓝本，补充前端需要展示/编辑的字段（如 `version_id`、`status`、`author`、`created_at`、`diff_summary` 等）。
  - 在 `WikiManager` 中设计最小可用的版本操作流程，例如：新建/编辑提交为「草稿版本」，管理员在 `AdminControlPanel` 中选择版本并标记为 `published`。
- **评论与标签机制（后续扩展）**
  - 为 `wiki_page_comments` 与 `wiki_page_tags + wiki_tags` 设计基础 UI 钩子（例如在 `DynamicWikiPage` 下方预留评论区域与标签展示/筛选区域）。
  - 文档中仅需描述字段与交互草图，具体实现可在后续迭代中细化。
- **细粒度权限与阵营玩法（后续扩展）**
  - 结合 `功能-权限等级地图.md` 与现有的阵营/地点/系统设定，定义 `wiki_page_permissions` 的最小字段集合（如 `min_level`、`allowed_factions`、`allowed_groups` 等）。
  - 在前端说明如何在拉取 Wiki 内容时判断访问权限，并给出「权限不足」时的统一反馈样式（例如跳转到权限说明页或展示部分内容+遮罩）。

> 优先级建议：
> - 当前迭代必须完成：阶段一全部 + 阶段二中的「权限体系与路由守卫」「Wiki 文本内容与 API 对齐」。
> - 可并行预研：阶段三中的版本与审核流程，先在 Mock 和管理端 UI 中打通基础操作。

附录：本文件维护约定

- **唯一设计源**：本文件是「游客 Mock 权限/线索系统 + Wiki 扩展」的唯一设计源，涉及这三者的新功能或重构时，应优先在本文件中更新设计，再开始编码。
- **关系图更新约定**：新增或调整模块时，应：
  - 在 9.1/9.2 的 Mermaid 图中增加或修改对应节点与连线；
  - 保持节点命名与代码中的组件/Hook/模块名尽量一致，必要时在节点标签中补充中文说明。
- **与其他文档的协同更新**
  - 若改动涉及权限等级或页面访问要求，应同步更新 `功能-权限等级地图.md` 中的对应表格行。
  - 若改动涉及 Wiki 路由或文本文档来源，应同步更新 `WIKI_INDEX_AND_CONTENT.md` 中的路径、来源说明与速查表。
- **Mock / 真实后端切换约定**：任何新增需要区分 Mock/真实后端的逻辑都应：
  - 通过 `src/lib/env.ts` 中的 `isMockEnabled` 进行控制，而不是自行读取环境变量；
  - 在本文件中简单记录其 Mock 行为与真实行为的差异，以便后续排查问题与扩展功能。