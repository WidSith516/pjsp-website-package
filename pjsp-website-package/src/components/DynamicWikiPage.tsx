import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { usePermission, PermissionBadge, PermissionProgress } from '../hooks/usePermission'
import ClueCollector, { PageClueManager } from './ClueCollector'
import { PermissionGate } from './CRTEffect'
import DynamicContent from './DynamicContent'
import ClueTracker from './ClueTracker'
import { api } from '../lib/api'
import { BookOpen, Shield, Search, Lock, Users, Map, Cpu, Settings, FileText, Database } from 'lucide-react'

interface DynamicWikiPageProps {
  pageId: string
  fallbackUrl?: string
  breadcrumbs?: { label: string; href?: string }[]
}

interface WikiPage {
  id: number
  page_id: string
  page_url: string
  title: string
  subtitle?: string
  content: string
  classification: string
  breadcrumbs: any
  required_level: number
  is_active: boolean
  created_at: string
  updated_at: string
}

export default function DynamicWikiPage({ pageId, fallbackUrl, breadcrumbs: fallbackBreadcrumbs }: DynamicWikiPageProps) {
  const { userLevel, collectedClues, getLevelInfo } = usePermission()
  const [wikiPage, setWikiPage] = useState<WikiPage | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showPermissionPanel, setShowPermissionPanel] = useState(false)
  const [currentLevelInfo, setCurrentLevelInfo] = useState(getLevelInfo())

  useEffect(() => {
    setCurrentLevelInfo(getLevelInfo())
  }, [userLevel, getLevelInfo])

  useEffect(() => {
    loadWikiPage()
  }, [pageId])

  const loadWikiPage = async () => {
    try {
      setLoading(true)
      setError(null)

      const data = await api.get<WikiPage>(`/wiki/pages/${pageId}`)

      if (!data) {
        throw new Error('页面未找到')
      }

      setWikiPage(data)
    } catch (err) {
      console.error('Error loading wiki page:', err)
      setError(err instanceof Error ? err.message : '加载页面失败')
    } finally {
      setLoading(false)
    }
  }

  const getClassificationColor = (level: string) => {
    switch (level) {
      case 'PUBLIC': return 'text-ind-green border-ind-green'
      case 'CLASSIFIED': return 'text-ind-blue border-ind-blue'
      case 'SECRET': return 'text-ind-orange border-ind-orange'
      case 'TOP_SECRET': return 'text-ind-red border-ind-red'
      default: return 'text-ind-muted border-ind-border'
    }
  }

  const getRequiredLevel = (classification: string) => {
    switch (classification) {
      case 'PUBLIC': return 1
      case 'CLASSIFIED': return 2
      case 'SECRET': return 3
      case 'TOP_SECRET': return 4
      default: return 1
    }
  }

  const renderMarkdown = (content: string) => {
    // 简单的Markdown渲染器
    const lines = content.split('\n')
    const elements: React.ReactNode[] = []
    let currentList: string[] = []
    let inList = false

    const flushList = () => {
      if (inList && currentList.length > 0) {
        elements.push(
          <ul key={elements.length} className="list-disc list-inside space-y-1 ml-4">
            {currentList.map((item, i) => (
              <li key={i} className="text-ind-gray">{item}</li>
            ))}
          </ul>
        )
        currentList = []
        inList = false
      }
    }

    lines.forEach((line, index) => {
      const trimmedLine = line.trim()

      if (!trimmedLine) {
        flushList()
        elements.push(<br key={index} />)
        return
      }

      // 标题处理
      if (trimmedLine.startsWith('### ')) {
        flushList()
        elements.push(
          <h3 key={elements.length} className="text-xl font-bold text-ind-white mt-6 mb-3">
            {trimmedLine.substring(4)}
          </h3>
        )
      } else if (trimmedLine.startsWith('## ')) {
        flushList()
        elements.push(
          <h2 key={elements.length} className="text-2xl font-bold text-ind-orange mt-8 mb-4">
            {trimmedLine.substring(3)}
          </h2>
        )
      } else if (trimmedLine.startsWith('# ')) {
        flushList()
        elements.push(
          <h1 key={elements.length} className="text-3xl font-bold text-ind-white mt-8 mb-6">
            {trimmedLine.substring(2)}
          </h1>
        )
      }
      // 列表项处理
      else if (trimmedLine.startsWith('- ') || trimmedLine.startsWith('* ')) {
        inList = true
        currentList.push(trimmedLine.substring(2))
      }
      // 链接处理
      else if (trimmedLine.includes('[') && trimmedLine.includes('](')) {
        flushList()
        const linkRegex = /\[([^\]]+)\]\(([^)]+)\)/g
        const parts = []
        let lastIndex = 0
        let match

        while ((match = linkRegex.exec(trimmedLine)) !== null) {
          const beforeLink = trimmedLine.substring(lastIndex, match.index)
          if (beforeLink) {
            parts.push(<span key={parts.length}>{beforeLink}</span>)
          }
          parts.push(
            <a
              key={parts.length}
              href={match[2]}
              className="text-ind-orange hover:text-ind-blue underline"
            >
              {match[1]}
            </a>
          )
          lastIndex = match.index + match[0].length
        }

        const afterLink = trimmedLine.substring(lastIndex)
        if (afterLink) {
          parts.push(<span key={parts.length}>{afterLink}</span>)
        }

        elements.push(
          <p key={elements.length} className="text-ind-gray mb-3">
            {parts}
          </p>
        )
      }
      // 普通段落
      else {
        flushList()
        elements.push(
          <p key={elements.length} className="text-ind-gray mb-3 leading-relaxed">
            {trimmedLine}
          </p>
        )
      }
    })

    flushList()
    return elements
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-ind-black text-ind-white p-6 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin w-8 h-8 border-2 border-ind-orange border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-ind-gray">加载中...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-ind-black text-ind-white p-6 flex items-center justify-center">
        <div className="text-center">
          <FileText className="w-12 h-12 mx-auto mb-4 text-ind-red opacity-50" />
          <h1 className="text-xl font-bold text-ind-red mb-2">页面加载失败</h1>
          <p className="text-ind-gray mb-4">{error}</p>
          {fallbackUrl && (
            <a
              href={fallbackUrl}
              className="inline-flex items-center gap-2 px-4 py-2 bg-ind-orange text-ind-black rounded-sm hover:bg-ind-orange/80 transition-colors"
            >
              返回原页面
            </a>
          )}
        </div>
      </div>
    )
  }

  if (!wikiPage) {
    return (
      <div className="min-h-screen bg-ind-black text-ind-white p-6 flex items-center justify-center">
        <div className="text-center">
          <FileText className="w-12 h-12 mx-auto mb-4 text-ind-muted opacity-50" />
          <h1 className="text-xl font-bold text-ind-muted mb-2">页面未找到</h1>
          <p className="text-ind-gray mb-4">请求的Wiki页面不存在</p>
          {fallbackUrl && (
            <a
              href={fallbackUrl}
              className="inline-flex items-center gap-2 px-4 py-2 bg-ind-orange text-ind-black rounded-sm hover:bg-ind-orange/80 transition-colors"
            >
              返回原页面
            </a>
          )}
        </div>
      </div>
    )
  }

  const requiredLevel = getRequiredLevel(wikiPage.classification)
  const hasAccess = userLevel >= requiredLevel
  const breadcrumbs = wikiPage.breadcrumbs || fallbackBreadcrumbs || []

  return (
    <ClueCollector pageId={wikiPage.page_id} pageUrl={wikiPage.page_url}>
      <div className="wiki-page">
        {/* 页面头部 */}
        <div className="mb-6 pb-4 border-b border-ind-border">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1">
              {/* 面包屑导航 */}
              {breadcrumbs.length > 0 && (
                <nav className="flex items-center gap-2 text-sm mb-3">
                  {breadcrumbs.map((item: any, i: number) => (
                    <div key={i} className="flex items-center gap-2">
                      {i > 0 && <span className="text-ind-border">/</span>}
                      {item.href ? (
                        <a href={item.href} className="text-ind-muted hover:text-ind-orange">
                          {item.label}
                        </a>
                      ) : (
                        <span className="text-ind-white">{item.label}</span>
                      )}
                    </div>
                  ))}
                </nav>
              )}

              {/* 页面标题 */}
              <h1 className="font-display text-2xl md:text-3xl font-bold text-ind-white mb-2">
                {wikiPage.title}
              </h1>
              {wikiPage.subtitle && (
                <p className="text-ind-muted">{wikiPage.subtitle}</p>
              )}
            </div>

            {/* 分类和权限标签 */}
            <div className="flex items-center gap-2 flex-shrink-0">
              <span className={`px-2 py-1 text-xs font-mono border rounded-sm ${getClassificationColor(wikiPage.classification)}`}>
                {wikiPage.classification}
              </span>
              <PermissionBadge level={userLevel} />
            </div>
          </div>
        </div>

        {/* 权限状态栏 */}
        <div className="flex items-center justify-between mb-6 p-3 bg-ind-dark border border-ind-border rounded-sm">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-ind-orange" />
              <span className="text-sm text-ind-gray">当前权限:</span>
              <PermissionBadge level={userLevel} showDescription />
            </div>
            <div className="flex items-center gap-2">
              <Search className="w-4 h-4 text-ind-blue" />
              <span className="text-sm text-ind-gray">已收集线索:</span>
              <span className="text-sm font-mono text-ind-white">{collectedClues.length}</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <PageClueManager />
            <button
              onClick={() => setShowPermissionPanel(!showPermissionPanel)}
              className="px-3 py-1 text-xs bg-ind-mid border border-ind-border rounded-sm hover:bg-ind-mid/80 transition-colors"
            >
              权限详情
            </button>
          </div>
        </div>

        {/* 权限进度 */}
        <PermissionProgress />

        {/* 线索追踪面板 */}
        <div className="mb-6">
          <ClueTracker pageId={wikiPage.page_id} />
        </div>

        {/* 后台管理入口 */}
        <div className="mb-6">
          <div className="bg-ind-mid border border-ind-border rounded-sm p-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-ind-orange mb-1">后台管理</h3>
                <p className="text-sm text-ind-gray">
                  {userLevel >= 4 ? 
                    '高级权限用户可以访问后台管理系统' : 
                    `当前权限等级: ${userLevel}，需要权限等级 4+ 才能访问管理功能`
                  }
                </p>
              </div>
              <div className="flex gap-2">
                <a
                  href="/admin-control"
                  className={`flex items-center gap-2 px-4 py-2 rounded-sm transition-colors ${
                    userLevel >= 4 ? 
                      'bg-ind-blue text-ind-white hover:bg-ind-blue/80' : 
                      'bg-ind-muted text-ind-muted cursor-not-allowed'
                  }`}
                  onClick={userLevel >= 4 ? undefined : (e) => e.preventDefault()}
                  title={userLevel >= 4 ? '内容管理系统' : '需要权限等级 4+ 才能访问'}
                >
                  <Database className="w-4 h-4" />
                  内容管理
                </a>
                <a
                  href="/admin"
                  className={`flex items-center gap-2 px-4 py-2 rounded-sm transition-colors ${
                    userLevel >= 4 ? 
                      'bg-ind-green text-ind-white hover:bg-ind-green/80' : 
                      'bg-ind-muted text-ind-muted cursor-not-allowed'
                  }`}
                  onClick={userLevel >= 4 ? undefined : (e) => e.preventDefault()}
                  title={userLevel >= 4 ? '系统管理' : '需要权限等级 4+ 才能访问'}
                >
                  <Settings className="w-4 h-4" />
                  系统管理
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* 权限升级面板 */}
        {showPermissionPanel && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="mb-6"
          >
            <div className="industrial-panel p-4 rounded-sm">
              <h3 className="font-display text-lg font-bold text-ind-orange mb-3">
                权限管理
              </h3>
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <h4 className="font-bold text-ind-white mb-2">当前状态</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-ind-muted">权限等级:</span>
                      <span className="text-ind-white">{currentLevelInfo.name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-ind-muted">访问范围:</span>
                      <span className="text-ind-white">{currentLevelInfo.accessText}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-ind-muted">已收集线索:</span>
                      <span className="text-ind-white">{collectedClues.length}</span>
                    </div>
                  </div>
                </div>
                <div>
                  <h4 className="font-bold text-ind-white mb-2">权限说明</h4>
                  <p className="text-sm text-ind-gray">{currentLevelInfo.description}</p>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* 权限检查内容 */}
        <PermissionGate
          requiredLevel={requiredLevel}
          currentLevel={userLevel}
          fallbackMessage={`需要权限等级 ${requiredLevel} 才能访问此内容。当前等级: ${userLevel}`}
          showCRT={true}
        >
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="prose prose-invert max-w-none"
          >
            {renderMarkdown(wikiPage.content)}
          </motion.div>
        </PermissionGate>

        {/* 页面导航建议 */}
        <div className="mt-8 pt-6 border-t border-ind-border">
          <h3 className="font-display text-lg font-bold text-ind-orange mb-3">
            相关条目
          </h3>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-3">
            <RelatedLink 
              href="/pjsp/wiki/systems/loop" 
              icon={Cpu} 
              title="三日轮回机制" 
              description="时空异常核心现象"
              requiredLevel={3}
            />
            <RelatedLink 
              href="/pjsp/wiki/factions/csa" 
              icon={Users} 
              title="联合航天局" 
              description="人类太空探索组织"
              requiredLevel={1}
            />
            <RelatedLink 
              href="/pjsp/wiki/blackstone" 
              icon={Lock} 
              title="红石起源" 
              description="月球背面异常物体"
              requiredLevel={2}
            />
            <RelatedLink 
              href="/pjsp/gallery" 
              icon={BookOpen} 
              title="档案库" 
              description="资料档案系统"
              requiredLevel={1}
            />
          </div>
        </div>
      </div>
    </ClueCollector>
  )
}

// 相关链接组件
interface RelatedLinkProps {
  href: string
  icon: React.ComponentType<{ className?: string }>
  title: string
  description: string
  requiredLevel: number
}

function RelatedLink({ href, icon: Icon, title, description, requiredLevel }: RelatedLinkProps) {
  const { userLevel } = usePermission()
  const hasAccess = userLevel >= requiredLevel

  return (
    <motion.div
      whileHover={{ scale: 1.02 }}
      className={`p-3 border rounded-sm transition-all ${
        hasAccess 
          ? 'bg-ind-dark border-ind-border hover:border-ind-orange hover:bg-ind-mid cursor-pointer' 
          : 'bg-ind-dark border-ind-border opacity-50'
      }`}
      onClick={() => hasAccess && (window.location.href = href)}
    >
      <div className="flex items-center gap-2 mb-2">
        <Icon className={`w-4 h-4 ${hasAccess ? 'text-ind-orange' : 'text-ind-muted'}`} />
        <h4 className={`font-bold text-sm ${hasAccess ? 'text-ind-white' : 'text-ind-muted'}`}>
          {title}
        </h4>
        {!hasAccess && <Lock className="w-3 h-3 text-ind-red" />}
      </div>
      <p className={`text-xs ${hasAccess ? 'text-ind-gray' : 'text-ind-muted'}`}>
        {description}
      </p>
      <div className="mt-2">
        <PermissionBadge level={requiredLevel} />
      </div>
    </motion.div>
  )
}
