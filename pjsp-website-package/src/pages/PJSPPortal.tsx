import { useState, useEffect } from 'react'
import { Routes, Route, Link, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Terminal, Database, Shield, Activity, ChevronRight, ChevronDown, 
  Menu, X, Search, Home, Book, Users, Clock, Map, Cpu, AlertTriangle,
  FileText, Star, ExternalLink, Zap
} from 'lucide-react'
import Navigation from '../components/Navigation'
import CountdownTimer from '../components/CountdownTimer'
import ARGTerminal from '../components/ARGTerminal'
import AssetGallery from '../components/AssetGallery'
import VideoPlayer from '../components/VideoPlayer'
import WikiPage from './WikiPage'
import DynamicWikiPage from '../components/DynamicWikiPage'
import DynamicContent from '../components/DynamicContent'
import PermissionManager from '../components/PermissionManager'
import { usePermission } from '../hooks/usePermission'
import { supabase } from '../lib/supabase'

// Wiki导航树结构
interface NavNode {
  id: string
  label: string
  icon?: React.ElementType
  href?: string
  children?: NavNode[]
  badge?: string
}

const wikiNavTree: NavNode[] = [
  { 
    id: 'home', 
    label: '概览', 
    icon: Home, 
    href: '/pjsp' 
  },
  {
    id: 'arg-section',
    label: '档案库',
    icon: Search,
    children: [
      { id: 'space-history', label: '项目空间历史', href: '/pjsp/wiki/space-history', badge: 'CLUE' },
      { id: 'technology', label: '技术档案', href: '/pjsp/wiki/technology', badge: 'CLASSIFIED' },
      { id: 'personnel', label: '人员档案', href: '/pjsp/wiki/personnel', badge: 'CLASSIFIED' },
      { id: 'experiments', label: '实验记录', href: '/pjsp/wiki/experiments', badge: 'TOP_SECRET' },
      { id: 'classified', label: '机密档案', href: '/pjsp/wiki/classified', badge: 'TOP_SECRET' },
    ]
  },
  {
    id: 'tools',
    label: '系统工具',
    icon: Terminal,
    children: [
      { id: 'terminal', label: '系统终端', href: '/pjsp/terminal', badge: 'ARG' },
      { id: 'gallery', label: '档案库', href: '/pjsp/gallery' },
      { id: 'permissions', label: '权限管理', href: '/pjsp/permissions' },
      { id: 'wiki-manager', label: 'Wiki 管理', href: '/wiki-manager' },
    ]
  },
  {
    id: 'worldview',
    label: '世界观',
    icon: Book,
    children: [
      { id: 'timeline', label: '历史时间线', href: '/pjsp/wiki/timeline' },
      { id: 'blackstone', label: '红石起源', href: '/pjsp/wiki/blackstone', badge: 'NEW' },
      { id: 'tech', label: '科技设定', href: '/pjsp/wiki/tech' },
    ]
  },
  {
    id: 'factions',
    label: '势力阵营',
    icon: Users,
    children: [
      { id: 'csa', label: '联合航天局', href: '/pjsp/wiki/factions/csa' },
      { id: 'mutants', label: '异变人员', href: '/pjsp/wiki/factions/mutants' },
      { id: 'machines', label: '失控机械', href: '/pjsp/wiki/factions/machines' },
      { id: 'polar', label: '极地联盟', href: '/pjsp/wiki/factions/polar' },
    ]
  },
  {
    id: 'locations',
    label: '地点设施',
    icon: Map,
    children: [
      { id: 'station', label: '轨道空间站', href: '/pjsp/wiki/locations/station' },
      { id: 'moon-base', label: '月球基地', href: '/pjsp/wiki/locations/moon' },
      { id: 'ground', label: '地面设施', href: '/pjsp/wiki/locations/ground' },
    ]
  },
  {
    id: 'systems',
    label: '系统机制',
    icon: Cpu,
    children: [
      { id: 'loop', label: '三日轮回', href: '/pjsp/wiki/systems/loop', badge: 'KEY' },
      { id: 'prism', label: '色光仪系统', href: '/pjsp/wiki/systems/prism' },
      { id: 'anomaly', label: '时空异常', href: '/pjsp/wiki/systems/anomaly' },
    ]
  },
  { id: 'gallery', label: '档案库', icon: Database, href: '/pjsp/gallery' },
  { id: 'terminal', label: '系统终端', icon: Terminal, href: '/pjsp/terminal' },
]

// 左侧导航组件
function WikiNav({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const [expanded, setExpanded] = useState<string[]>(['worldview', 'factions'])
  const location = useLocation()

  const toggleExpand = (id: string) => {
    setExpanded(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])
  }

  const renderNavItem = (node: NavNode, depth = 0) => {
    const hasChildren = node.children && node.children.length > 0
    const isExpanded = expanded.includes(node.id)
    const isActive = node.href === location.pathname
    const Icon = node.icon

    return (
      <div key={node.id}>
        <div
          className={`flex items-center gap-2 px-3 py-2 cursor-pointer transition-all text-sm
            ${depth > 0 ? 'pl-' + (depth * 4 + 3) : ''}
            ${isActive ? 'bg-ind-orange/20 text-ind-orange border-l-2 border-ind-orange' : 'text-ind-gray hover:bg-ind-mid/50 hover:text-ind-white border-l-2 border-transparent'}
          `}
          onClick={() => hasChildren ? toggleExpand(node.id) : undefined}
        >
          {hasChildren ? (
            isExpanded ? <ChevronDown className="w-3 h-3 text-ind-muted" /> : <ChevronRight className="w-3 h-3 text-ind-muted" />
          ) : <span className="w-3" />}
          
          {Icon && <Icon className="w-4 h-4" />}
          
          {node.href ? (
            <Link to={node.href} className="flex-1" onClick={onClose}>{node.label}</Link>
          ) : (
            <span className="flex-1">{node.label}</span>
          )}
          
          {node.badge && (
            <span className={`px-1.5 py-0.5 text-xs rounded-sm ${node.badge === 'NEW' ? 'bg-ind-green text-ind-black' : 'bg-ind-orange text-ind-black'}`}>
              {node.badge}
            </span>
          )}
        </div>
        
        {hasChildren && isExpanded && (
          <div className="border-l border-ind-border/50 ml-4">
            {node.children!.map(child => renderNavItem(child, depth + 1))}
          </div>
        )}
      </div>
    )
  }

  return (
    <aside className={`wiki-nav bg-ind-dark border-r border-ind-border flex flex-col h-full ${isOpen ? 'open' : ''}`}>
      {/* 导航头部 */}
      <div className="p-4 border-b border-ind-border">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display text-ind-orange font-bold text-sm tracking-wider">知识库</h2>
          <button onClick={onClose} className="md:hidden text-ind-muted hover:text-ind-white">
            <X className="w-5 h-5" />
          </button>
        </div>
        
        {/* 搜索框 */}
        <div className="relative">
          <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 text-ind-muted" />
          <input 
            type="text" 
            placeholder="搜索条目..."
            className="w-full pl-8 pr-3 py-2 bg-ind-black border border-ind-border rounded-sm text-sm text-ind-white placeholder:text-ind-muted focus:border-ind-orange outline-none"
          />
        </div>
      </div>
      
      {/* 导航树 */}
      <nav className="flex-1 overflow-y-auto py-2">
        {wikiNavTree.map(node => renderNavItem(node))}
      </nav>
      
      {/* 导航底部状态 */}
      <div className="p-3 border-t border-ind-border bg-ind-black/50">
        <div className="flex items-center gap-2 text-xs">
          <div className="w-2 h-2 rounded-full bg-ind-green animate-pulse" />
          <span className="text-ind-muted">系统在线</span>
          <span className="text-ind-border ml-auto">v2.0.4</span>
        </div>
      </div>
    </aside>
  )
}

// 右侧信息栏组件
function WikiSidebar({ pageData }: { pageData?: any }) {
  const quickLinks = [
    { label: '三日轮回机制', href: '/pjsp/wiki/systems/loop', hot: true },
    { label: '红石研究报告', href: '/pjsp/wiki/blackstone' },
    { label: '色光仪技术文档', href: '/pjsp/wiki/systems/prism' },
    { label: '阵营关系图', href: '/pjsp/wiki/factions/csa' },
  ]

  const recentUpdates = [
    { title: '时空异常分类更新', date: '2天前', type: 'update' },
    { title: '新增极地联盟档案', date: '5天前', type: 'new' },
    { title: '轨道站地图修正', date: '1周前', type: 'fix' },
  ]

  return (
    <aside className="wiki-sidebar bg-ind-dark border-l border-ind-border flex flex-col h-full overflow-y-auto">
      {/* 页面信息面板 */}
      <div className="p-4 border-b border-ind-border">
        <h3 className="font-display text-ind-orange text-sm font-bold mb-3 flex items-center gap-2">
          <FileText className="w-4 h-4" />
          页面信息
        </h3>
        <div className="space-y-2 text-xs">
          <div className="flex justify-between">
            <span className="text-ind-muted">分类</span>
            <span className="text-ind-gray">系统概览</span>
          </div>
          <div className="flex justify-between">
            <span className="text-ind-muted">安全等级</span>
            <span className="text-ind-orange">CLASSIFIED</span>
          </div>
          <div className="flex justify-between">
            <span className="text-ind-muted">最后更新</span>
            <span className="text-ind-gray">2026-01-02</span>
          </div>
          <div className="flex justify-between">
            <span className="text-ind-muted">贡献者</span>
            <span className="text-ind-gray">CSA-Research</span>
          </div>
        </div>
      </div>

      {/* 快速链接 */}
      <div className="p-4 border-b border-ind-border">
        <h3 className="font-display text-ind-orange text-sm font-bold mb-3 flex items-center gap-2">
          <Star className="w-4 h-4" />
          热门条目
        </h3>
        <div className="space-y-1">
          {quickLinks.map((link, i) => (
            <Link 
              key={i}
              to={link.href}
              className="flex items-center gap-2 px-2 py-1.5 text-xs text-ind-gray hover:text-ind-orange hover:bg-ind-mid/50 rounded-sm transition-colors"
            >
              <ChevronRight className="w-3 h-3" />
              <span className="flex-1">{link.label}</span>
              {link.hot && <Zap className="w-3 h-3 text-ind-orange" />}
            </Link>
          ))}
        </div>
      </div>

      {/* 最近更新 */}
      <div className="p-4 border-b border-ind-border">
        <h3 className="font-display text-ind-orange text-sm font-bold mb-3 flex items-center gap-2">
          <Clock className="w-4 h-4" />
          最近更新
        </h3>
        <div className="space-y-2">
          {recentUpdates.map((item, i) => (
            <div key={i} className="text-xs">
              <div className="flex items-center gap-1 mb-0.5">
                <span className={`px-1 py-0.5 rounded-sm ${
                  item.type === 'new' ? 'bg-ind-green/20 text-ind-green' :
                  item.type === 'update' ? 'bg-ind-blue/20 text-ind-blue' :
                  'bg-ind-orange/20 text-ind-orange'
                }`}>
                  {item.type === 'new' ? 'NEW' : item.type === 'update' ? 'UPD' : 'FIX'}
                </span>
                <span className="text-ind-border">{item.date}</span>
              </div>
              <p className="text-ind-gray">{item.title}</p>
            </div>
          ))}
        </div>
      </div>

      {/* 管理 */}
      <div className="p-4 border-t border-ind-border">
        <h3 className="font-display text-ind-orange text-sm font-bold mb-2">
          管理
        </h3>
        <Link
          to="/wiki-manager"
          className="flex items-center gap-2 px-2 py-1.5 text-xs text-ind-gray hover:text-ind-orange hover:bg-ind-mid/50 rounded-sm transition-colors"
        >
          <FileText className="w-3 h-3" />
          <span>在 Wiki 管理中新增页面</span>
        </Link>
      </div>

      {/* 警告面板 */}
      <div className="p-4 m-3 bg-ind-red/10 border border-ind-red/30 rounded-sm">
        <div className="flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 text-ind-red flex-shrink-0 mt-0.5" />
          <div className="text-xs">
            <p className="text-ind-red font-bold mb-1">安全提醒</p>
            <p className="text-ind-gray">部分档案包含时空干扰信息，请谨慎阅读。</p>
          </div>
        </div>
      </div>

      {/* 仪表盘装饰 */}
      <div className="p-4 mt-auto">
        <div className="industrial-panel p-3 rounded-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-ind-muted text-xs">系统负载</span>
            <span className="text-ind-green text-xs font-mono">47%</span>
          </div>
          <div className="h-1 bg-ind-black rounded-full overflow-hidden">
            <div className="h-full w-[47%] bg-ind-green rounded-full" />
          </div>
          <div className="flex items-center justify-between mt-3 mb-2">
            <span className="text-ind-muted text-xs">数据同步</span>
            <span className="text-ind-orange text-xs font-mono">ACTIVE</span>
          </div>
          <div className="h-1 bg-ind-black rounded-full overflow-hidden">
            <div className="h-full bg-ind-orange rounded-full animate-pulse" style={{width: '100%'}} />
          </div>
        </div>
      </div>
    </aside>
  )
}

// 面包屑组件
function Breadcrumb({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav className="flex items-center gap-2 text-sm mb-4">
      <Link to="/pjsp" className="text-ind-muted hover:text-ind-orange">
        <Home className="w-4 h-4" />
      </Link>
      {items.map((item, i) => (
        <div key={i} className="flex items-center gap-2">
          <ChevronRight className="w-3 h-3 text-ind-border" />
          {item.href ? (
            <Link to={item.href} className="text-ind-muted hover:text-ind-orange">{item.label}</Link>
          ) : (
            <span className="text-ind-white">{item.label}</span>
          )}
        </div>
      ))}
    </nav>
  )
}

// Wiki内容页面模板
function WikiArticle({ 
  title, 
  subtitle,
  classification = 'PUBLIC',
  breadcrumbs,
  children 
}: { 
  title: string
  subtitle?: string
  classification?: string
  breadcrumbs: { label: string; href?: string }[]
  children: React.ReactNode 
}) {
  return (
    <article className="wiki-article">
      <Breadcrumb items={breadcrumbs} />
      
      {/* 文章头部 */}
      <header className="mb-6 pb-4 border-b border-ind-border">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl md:text-3xl font-bold text-ind-white mb-2">{title}</h1>
            {subtitle && <p className="text-ind-muted">{subtitle}</p>}
          </div>
          <span className={`px-2 py-1 text-xs font-mono rounded-sm flex-shrink-0 ${
            classification === 'TOP_SECRET' ? 'bg-ind-red text-ind-white' :
            classification === 'CLASSIFIED' ? 'bg-ind-orange text-ind-black' :
            'bg-ind-green text-ind-black'
          }`}>
            {classification}
          </span>
        </div>
      </header>
      
      {/* 文章内容 */}
      <div className="wiki-content prose prose-invert max-w-none">
        {children}
      </div>
    </article>
  )
}

// 仪表盘页面
function Dashboard() {
  const [videos, setVideos] = useState<any[]>([])

  useEffect(() => {
    supabase.from('video_content').select('*').eq('visibility', 'public').limit(2).then(({ data }) => {
      if (data) setVideos(data)
    })
  }, [])

  const stats = [
    { icon: Activity, label: '系统状态', value: 'OPERATIONAL', color: 'text-ind-green' },
    { icon: Shield, label: '安全等级', value: 'YELLOW', color: 'text-ind-orange' },
    { icon: Database, label: '档案记录', value: '1,247', color: 'text-ind-blue' },
    { icon: Terminal, label: '终端会话', value: '23', color: 'text-ind-muted' },
  ]

  return (
    <WikiArticle 
      title="PJSP 内部系统" 
      subtitle="色光仪项目综合管理平台"
      classification="CLASSIFIED"
      breadcrumbs={[{ label: '系统概览' }]}
    >
      {/* 状态卡片 */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        {stats.map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="industrial-panel p-4 rounded-sm"
          >
            <div className="flex items-center gap-3">
              <stat.icon className={`w-7 h-7 ${stat.color}`} />
              <div>
                <p className="text-ind-muted text-xs font-mono">{stat.label}</p>
                <p className={`font-display font-bold ${stat.color}`}>{stat.value}</p>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* 内容区域 */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* 终端 */}
        <div>
          <h2 className="font-display text-lg font-bold mb-3 text-ind-orange flex items-center gap-2">
            <Terminal className="w-5 h-5" />
            命令终端
          </h2>
          <ARGTerminal sessionId="default-session" userLevel={1} collectedClues={[]} />
        </div>

        {/* 任务简报 */}
        <div>
          <h2 className="font-display text-lg font-bold mb-3 text-ind-orange flex items-center gap-2">
            <FileText className="w-5 h-5" />
            任务简报
          </h2>
          <div className="industrial-panel rounded-sm p-5 h-[500px] overflow-y-auto">
            <h3 className="text-ind-orange font-display font-bold mb-3">PROJECT SPACE - PHASE III</h3>
            <p className="text-ind-gray text-sm mb-4">
              色光仪项目是联合航天局的核心研究项目，旨在通过轨道棱镜阵列优化太阳能收集效率，
              为人类文明从行星级向恒星级过渡提供清洁能源解决方案。
            </p>
            
            <h4 className="text-ind-blue font-display font-bold mt-4 mb-2">当前目标</h4>
            <ul className="text-ind-muted text-sm space-y-1 list-disc list-inside">
              <li>完成宇宙棱镜卫星网络最终校准</li>
              <li>监控红石异常物体活动</li>
              <li>维护站内安全协议</li>
              <li>记录所有时空异常事件</li>
            </ul>

            <h4 className="text-ind-red font-display font-bold mt-4 mb-2">威胁评估</h4>
            <p className="text-ind-gray text-sm">
              当前威胁等级：<span className="text-ind-orange font-bold">YELLOW</span><br/>
              检测到局部时空扰动。建议所有人员保持警惕。
            </p>

            <div className="mt-4 p-3 bg-ind-black rounded-sm border border-ind-border">
              <p className="text-ind-muted text-xs font-mono">
                [ENCRYPTED] 72小时轮回周期已确认。当前迭代次数：未知。
                使用终端命令获取更多信息。
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 视频区域 */}
      {videos.length > 0 && (
        <div className="mt-6">
          <h2 className="font-display text-lg font-bold mb-3 text-ind-orange">相关视频资料</h2>
          <div className="grid md:grid-cols-2 gap-4">
            {videos.map(v => (
              <VideoPlayer key={v.id} src={v.video_url} poster={v.poster_url} title={v.title} />
            ))}
          </div>
        </div>
      )}
    </WikiArticle>
  )
}

// Wiki文章页面 - 三日轮回
function ThreeDayLoopPage() {
  return (
    <WikiArticle 
      title="三日轮回机制" 
      subtitle="时空异常核心现象研究报告"
      classification="TOP_SECRET"
      breadcrumbs={[{ label: '系统机制', href: '/pjsp' }, { label: '三日轮回' }]}
    >
      <div className="bg-ind-red/10 border border-ind-red/30 rounded-sm p-4 mb-6">
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-ind-red flex-shrink-0" />
          <div>
            <p className="text-ind-red font-bold mb-1">最高机密</p>
            <p className="text-ind-gray text-sm">本文档包含可能导致认知危害的信息。阅读前请确认您的安全许可等级。</p>
          </div>
        </div>
      </div>

      <h2 className="text-ind-orange font-display text-xl font-bold mb-3 mt-6">概述</h2>
      <p className="text-ind-gray mb-4">
        三日轮回是色光仪项目观测到的核心时空异常现象。该现象导致特定区域内的时间流以72小时为周期不断重复，
        所有事件、物理状态均会在周期结束时重置至初始点。
      </p>

      <h2 className="text-ind-orange font-display text-xl font-bold mb-3 mt-6">发现经过</h2>
      <p className="text-ind-gray mb-4">
        1985年，联合航天局在对月球背面红石进行例行监测时，首次检测到异常的时空扰动信号。
        经过连续观测，研究人员发现空间站周围的时间流呈现周期性波动特征。
      </p>

      <div className="industrial-panel p-4 rounded-sm my-6">
        <h3 className="text-ind-blue font-display font-bold mb-2">关键参数</h3>
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <span className="text-ind-muted">周期长度：</span>
            <span className="text-ind-white font-mono">72:00:00</span>
          </div>
          <div>
            <span className="text-ind-muted">影响范围：</span>
            <span className="text-ind-white font-mono">~500km</span>
          </div>
          <div>
            <span className="text-ind-muted">重置精度：</span>
            <span className="text-ind-white font-mono">99.97%</span>
          </div>
          <div>
            <span className="text-ind-muted">已知迭代：</span>
            <span className="text-ind-orange font-mono">UNKNOWN</span>
          </div>
        </div>
      </div>

      <h2 className="text-ind-orange font-display text-xl font-bold mb-3 mt-6">机制理论</h2>
      <p className="text-ind-gray mb-4">
        当前主流理论认为，三日轮回现象与红石释放的时空光波存在直接关联。红石可能是某种高维存在设置的
        "时间锚点"，将特定区域的时间线锁定在固定周期内循环。
      </p>

      <h2 className="text-ind-orange font-display text-xl font-bold mb-3 mt-6">应对措施</h2>
      <ul className="text-ind-gray space-y-2 list-disc list-inside">
        <li>所有关键数据必须在周期结束前上传至轮回外服务器</li>
        <li>人员记忆保留仅限特定个体，原因未知</li>
        <li>任何试图打破轮回的行为都可能导致时空坍塌</li>
      </ul>
    </WikiArticle>
  )
}

// Wiki文章页面 - 联合航天局
function CSAFactionPage() {
  return (
    <WikiArticle 
      title="联合航天局 (CSA)" 
      subtitle="Combined Space Agency - 人类太空探索的先驱"
      classification="PUBLIC"
      breadcrumbs={[{ label: '势力阵营', href: '/pjsp' }, { label: '联合航天局' }]}
    >
      <div className="float-right ml-4 mb-4 w-64">
        <div className="industrial-frame p-4 bg-ind-dark">
          <div className="text-center mb-3">
            <div className="w-20 h-20 mx-auto bg-ind-orange/20 rounded-full flex items-center justify-center mb-2">
              <Shield className="w-10 h-10 text-ind-orange" />
            </div>
            <h3 className="font-display font-bold text-ind-white">CSA</h3>
            <p className="text-ind-muted text-xs">Combined Space Agency</p>
          </div>
          <div className="space-y-2 text-xs border-t border-ind-border pt-3">
            <div className="flex justify-between">
              <span className="text-ind-muted">成立时间</span>
              <span className="text-ind-white">1972年</span>
            </div>
            <div className="flex justify-between">
              <span className="text-ind-muted">总部位置</span>
              <span className="text-ind-white">日内瓦</span>
            </div>
            <div className="flex justify-between">
              <span className="text-ind-muted">成员国</span>
              <span className="text-ind-white">美/苏/中/欧</span>
            </div>
            <div className="flex justify-between">
              <span className="text-ind-muted">当前状态</span>
              <span className="text-ind-green">活跃</span>
            </div>
          </div>
        </div>
      </div>

      <h2 className="text-ind-orange font-display text-xl font-bold mb-3">组织简介</h2>
      <p className="text-ind-gray mb-4">
        联合航天局是1972年由美国、苏联、中国及欧洲主要国家联合成立的国际太空探索组织。
        该组织的成立标志着人类放下冷战分歧，共同迈向星际文明的里程碑时刻。
      </p>

      <h2 className="text-ind-orange font-display text-xl font-bold mb-3 mt-6">成立背景</h2>
      <p className="text-ind-gray mb-4">
        1972年阿波罗17号任务在月球背面意外发现不明物体（即"红石"）后，各国意识到这一发现的重大意义
        超越了任何地缘政治竞争。在联合国紧急协调下，主要航天国家签署了《日内瓦太空合作协定》，
        正式成立联合航天局。
      </p>

      <h2 className="text-ind-orange font-display text-xl font-bold mb-3 mt-6">核心项目</h2>
      <div className="grid md:grid-cols-2 gap-4 my-4">
        <div className="industrial-panel p-4 rounded-sm">
          <h3 className="text-ind-blue font-bold mb-2">色光仪项目</h3>
          <p className="text-ind-muted text-sm">通过轨道棱镜阵列优化太阳能收集，为人类文明提供清洁能源</p>
        </div>
        <div className="industrial-panel p-4 rounded-sm">
          <h3 className="text-ind-blue font-bold mb-2">红石研究</h3>
          <p className="text-ind-muted text-sm">对月球背面异常物体的持续监测与研究</p>
        </div>
      </div>

      <h2 className="text-ind-orange font-display text-xl font-bold mb-3 mt-6">组织架构</h2>
      <ul className="text-ind-gray space-y-2 list-disc list-inside">
        <li><strong>理事会</strong> - 由成员国代表组成的最高决策机构</li>
        <li><strong>科研部</strong> - 负责所有科学研究项目</li>
        <li><strong>工程部</strong> - 负责航天器和设施建设</li>
        <li><strong>安全部</strong> - 负责信息安全和人员保护</li>
      </ul>
    </WikiArticle>
  )
}

// 通用Wiki页面（占位）
function GenericWikiPage({ title, category }: { title: string; category: string }) {
  return (
    <WikiArticle 
      title={title} 
      subtitle="内容建设中..."
      classification="CLASSIFIED"
      breadcrumbs={[{ label: category, href: '/pjsp' }, { label: title }]}
    >
      <div className="industrial-panel p-8 text-center rounded-sm">
        <Database className="w-12 h-12 text-ind-muted mx-auto mb-4" />
        <h3 className="text-ind-white font-display font-bold mb-2">档案加载中</h3>
        <p className="text-ind-muted text-sm">该条目正在整理归档，请稍后访问或使用终端查询更多信息。</p>
      </div>
    </WikiArticle>
  )
}

function GalleryPage() {
  return (
    <WikiArticle 
      title="档案库" 
      subtitle="联合航天局资料档案系统"
      classification="CLASSIFIED"
      breadcrumbs={[{ label: '档案库' }]}
    >
      <p className="text-ind-muted mb-6">访问联合航天局的资料档案。部分内容需要更高权限等级。</p>
      <AssetGallery />
    </WikiArticle>
  )
}

function TerminalPage() {
  const { sessionId, userLevel, collectedClues } = usePermission()

  return (
    <div className="terminal-page">
      {/* 页面头部 */}
      <div className="mb-6 pb-4 border-b border-ind-border">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1">
            {/* 面包屑导航 */}
            <nav className="flex items-center gap-2 text-sm mb-3">
              <a href="/pjsp" className="text-ind-muted hover:text-ind-orange">
                项目空间
              </a>
              <span className="text-ind-border">/</span>
              <span className="text-ind-white">系统终端</span>
            </nav>

            {/* 页面标题 */}
            <h1 className="font-display text-2xl md:text-3xl font-bold text-ind-white mb-2">
              系统终端
            </h1>
            <p className="text-ind-muted">命令行访问接口 - ARG解密系统</p>
          </div>

          {/* 分类和权限标签 */}
          <div className="flex items-center gap-2 flex-shrink-0">
            <span className="px-2 py-1 text-xs font-mono border rounded-sm text-ind-blue border-ind-blue">
              CLASSIFIED
            </span>
          </div>
        </div>
      </div>

      {/* 终端内容 */}
      <div className="space-y-6">
        <div className="industrial-panel p-6 rounded-sm">
          <p className="text-ind-muted mb-4">
            使用命令行界面访问系统功能和ARG解密。输入 "help" 获取可用命令列表。
          </p>
          <ARGTerminal 
            sessionId={sessionId} 
            userLevel={userLevel} 
            collectedClues={collectedClues}
          />
        </div>

        {/* 使用说明 */}
        <div className="bg-ind-dark border border-ind-border rounded-sm p-4">
          <h3 className="font-bold text-ind-orange mb-3">使用说明</h3>
          <div className="text-sm text-ind-gray space-y-2">
            <p>• 在终端中直接输入线索代码可以收集线索</p>
            <p>• 使用 "scan" 命令扫描页面隐藏线索</p>
            <p>• 使用 "clues" 命令查看已收集的线索</p>
            <p>• 收集足够线索后使用 "upgrade" 命令升级权限</p>
            <p>• 尝试输入页面中发现的密码和代码</p>
          </div>
        </div>
      </div>
    </div>
  )
}

// ARG Wiki页面组件，使用WikiPage组件和权限系统
function ARGWikiPage({ 
  pageId, 
  pageUrl, 
  title, 
  subtitle, 
  classification, 
  breadcrumbs,
  hasDynamicContent = false
}: {
  pageId: string
  pageUrl: string
  title: string
  subtitle: string
  classification: 'PUBLIC' | 'CLASSIFIED' | 'SECRET' | 'TOP_SECRET'
  breadcrumbs: { label: string; href?: string }[]
  hasDynamicContent?: boolean
}) {
  return (
    <WikiPage
      pageId={pageId}
      pageUrl={pageUrl}
      title={title}
      subtitle={subtitle}
      classification={classification}
      breadcrumbs={breadcrumbs}
    >
      <div className="industrial-panel p-8 rounded-sm">
        <h3 className="font-display text-xl font-bold text-ind-orange mb-4">
          {title}
        </h3>
        <p className="text-ind-gray mb-4">
          {subtitle}
        </p>
        <div className="space-y-4 text-sm text-ind-gray">
          {pageId === 'space-history' && (
            <>
              <p>
                <DynamicContent pageId={pageId} elementId="hidden-text-1">
                  联合航天局成立
                </DynamicContent>
                于1972年，最初的目标是探索太空边界。在过去的50年中，我们取得了重大突破。
              </p>
              <p>项目空间的核心使命是研究颜色频谱技术，该技术可以操控光的波长和频率，为太空探索提供了新的可能性。</p>
              <div className="bg-ind-dark border border-ind-border rounded-sm p-4">
                <h4 className="font-bold text-ind-orange mb-2">重要发现</h4>
                <p>
                  在1972年的月球背面任务中，探险队发现了一种神秘的黑色物质，后来被称为
                  <DynamicContent pageId={pageId} elementId="color-change-1">
                    联合航天局
                  </DynamicContent>
                  。这种物质的性质至今仍是未解之谜。
                </p>
              </div>
              <div className="mt-4 p-3 bg-ind-mid border border-ind-border rounded-sm">
                <p className="text-ind-gray text-sm">
                  💡 <strong>提示：</strong>将鼠标悬停在某些文字上可能会发现隐藏信息。
                  使用系统终端输入线索代码可以解锁更多内容。
                </p>
              </div>
            </>
          )}
          {pageId === 'technology' && (
            <>
              <p>光谱仪系统是项目空间的核心技术之一。该系统能够分析和操控不同波长的光线。</p>
              <p className="text-ind-red font-bold">
                ⚠️ 机密信息：
                <DynamicContent pageId={pageId} elementId="hyperlink-1">
                  第VII号文件包含关键技术参数
                </DynamicContent>
              </p>
              <div className="bg-ind-mid border border-ind-border rounded-sm p-4">
                <h4 className="font-bold text-ind-orange mb-2">技术参数</h4>
                <ul className="list-disc list-inside space-y-1 text-ind-gray">
                  <li>频谱范围：380nm - 780nm</li>
                  <li>分辨率：0.1nm</li>
                  <li>功率输出：1000W</li>
                  <li>能效比：85%</li>
                </ul>
              </div>
            </>
          )}
          {pageId === 'personnel' && (
            <>
              <p>项目空间的核心团队由顶尖科学家和工程师组成。</p>
              <p className="text-ind-orange">
                Dr. Chen负责光谱仪技术研究，其实验室位于
                <DynamicContent pageId={pageId} elementId="hidden-clue-1">
                  地下三层，编号LAB-7421
                </DynamicContent>
              </p>
              <div className="grid md:grid-cols-2 gap-4">
                <div className="bg-ind-dark border border-ind-border rounded-sm p-4">
                  <h4 className="font-bold text-ind-orange mb-2">Dr. Chen Wei</h4>
                  <p className="text-sm text-ind-gray">首席光谱仪工程师</p>
                  <p className="text-sm text-ind-muted mt-2">专长：光学物理学、光谱分析</p>
                </div>
                <div className="bg-ind-dark border border-ind-border rounded-sm p-4">
                  <h4 className="font-bold text-ind-orange mb-2">Dr. Sarah Liu</h4>
                  <p className="text-sm text-ind-gray">时空物理研究所所长</p>
                  <p className="text-sm text-ind-muted mt-2">专长：量子力学、时空理论</p>
                </div>
              </div>
            </>
          )}
          {pageId === 'experiments' && (
            <>
              <p>最新的颜色频谱实验已经取得了突破性进展。</p>
              <p className="text-ind-red font-bold">⚠️ 机密：实验结果存储在加密服务器上，需要特殊权限才能访问。</p>
              <div className="bg-ind-mid border border-ind-border rounded-sm p-4">
                <h4 className="font-bold text-ind-orange mb-2">实验记录 - 第47次测试</h4>
                <p className="text-ind-gray text-sm mb-3">在系统终端输入密码解锁更多实验细节：</p>
                <div className="bg-ind-dark border border-ind-border rounded p-3 font-mono text-sm">
                  <DynamicContent pageId={pageId} elementId="terminal-clue-1">
                    输入密码解锁
                  </DynamicContent>
                </div>
                <div className="mt-4">
                  <p className="text-sm text-ind-gray mb-2">日期：2024年12月15日</p>
                  <p className="text-sm text-ind-gray">结果：成功创建了稳定的光谱场，时长持续72小时。</p>
                  <p className="text-sm text-ind-orange mt-2">异常现象：检测到轻微的时空扰动。</p>
                </div>
              </div>
            </>
          )}
          {pageId === 'classified' && (
            <>
              <p className="text-ind-red text-lg font-bold">⚠️ 最高机密 ⚠️</p>
              <p>项目SPACE的真实目标并非颜色频谱研究，而是<strong>时空穿越技术</strong>的研发。</p>
              <p>光谱仪实际上是时空门的原型机，能够打开通往平行宇宙的通道。</p>
              <p className="text-ind-orange">这一发现可能改变人类对宇宙的认知。</p>
              <div className="bg-ind-red/10 border border-ind-red rounded-sm p-4 mt-4">
                <h4 className="font-bold text-ind-red mb-2">时空门协议</h4>
                <p className="text-sm text-ind-gray">代号：Project Tesseract</p>
                <p className="text-sm text-ind-gray">负责人：Dr. Sarah Liu</p>
                <p className="text-sm text-ind-gray">状态：Beta测试阶段</p>
                <p className="text-sm text-ind-orange mt-2">警告：未经授权的时空穿越尝试可能导致不可预知的后果。</p>
              </div>
            </>
          )}
        </div>
      </div>
    </WikiPage>
  )
}

export default function PJSPPortal() {
  const [navOpen, setNavOpen] = useState(false)

  return (
    <div className="min-h-screen bg-ind-black text-ind-white">
      <Navigation />
      <CountdownTimer />
      
      {/* Wiki三栏布局 */}
      <div className="pt-14 wiki-layout">
        {/* 左侧导航 */}
        <WikiNav isOpen={navOpen} onClose={() => setNavOpen(false)} />
        
        {/* 主内容区 */}
        <main className="wiki-content bg-ind-black overflow-y-auto p-6">
          {/* 移动端菜单按钮 */}
          <button 
            onClick={() => setNavOpen(true)}
            className="md:hidden fixed bottom-4 left-4 z-30 w-12 h-12 bg-ind-orange rounded-full flex items-center justify-center shadow-lg"
          >
            <Menu className="w-6 h-6 text-ind-black" />
          </button>

          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/gallery" element={<GalleryPage />} />
            <Route path="/terminal" element={<TerminalPage />} />
            <Route path="/permissions" element={<PermissionsPage />} />
            <Route path="/wiki/systems/loop" element={<ThreeDayLoopPage />} />
            <Route path="/wiki/factions/csa" element={<CSAFactionPage />} />
            <Route path="/wiki/timeline" element={<GenericWikiPage title="历史时间线" category="世界观" />} />
            <Route path="/wiki/blackstone" element={<GenericWikiPage title="红石起源" category="世界观" />} />
            <Route path="/wiki/tech" element={<GenericWikiPage title="科技设定" category="世界观" />} />
            <Route path="/wiki/factions/mutants" element={<GenericWikiPage title="异变人员" category="势力阵营" />} />
            <Route path="/wiki/factions/machines" element={<GenericWikiPage title="失控机械" category="势力阵营" />} />
            <Route path="/wiki/factions/polar" element={<GenericWikiPage title="极地联盟" category="势力阵营" />} />
            <Route path="/wiki/locations/station" element={<GenericWikiPage title="轨道空间站" category="地点设施" />} />
            <Route path="/wiki/locations/moon" element={<GenericWikiPage title="月球基地" category="地点设施" />} />
            <Route path="/wiki/locations/ground" element={<GenericWikiPage title="地面设施" category="地点设施" />} />
            <Route path="/wiki/systems/prism" element={<GenericWikiPage title="色光仪系统" category="系统机制" />} />
            <Route path="/wiki/systems/anomaly" element={<GenericWikiPage title="时空异常" category="系统机制" />} />
            
            {/* 动态Wiki页面，从数据库加载内容 */}
            <Route path="/wiki/space-history" element={<DynamicWikiPage 
              pageId="space-history" 
              fallbackUrl="/pjsp"
            />} />
            <Route path="/wiki/factions/csa" element={<DynamicWikiPage 
              pageId="csa-faction" 
              fallbackUrl="/pjsp"
            />} />
            <Route path="/wiki/blackstone" element={<DynamicWikiPage 
              pageId="blackstone" 
              fallbackUrl="/pjsp"
            />} />
          </Routes>
        </main>
        
        {/* 右侧信息栏 */}
        <WikiSidebar />
      </div>

      {/* 移动端导航遮罩 */}
      <AnimatePresence>
        {navOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-ind-black/80 z-30 md:hidden"
            onClick={() => setNavOpen(false)}
          />
        )}
      </AnimatePresence>
    </div>
  )
}

function PermissionsPage() {
  return (
    <div className="permissions-page">
      <PermissionManager />
    </div>
  )
}
