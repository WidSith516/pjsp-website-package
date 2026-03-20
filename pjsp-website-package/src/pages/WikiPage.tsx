import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { usePermission, PermissionBadge, PermissionProgress } from '../hooks/usePermission'
import ClueCollector, { PageClueManager } from '../components/ClueCollector'
import { PermissionGate } from '../components/CRTEffect'
import DynamicContent from '../components/DynamicContent'
import ClueTracker from '../components/ClueTracker'
import { BookOpen, Shield, Search, Lock, Users, Map, Cpu, Settings, Database } from 'lucide-react'

interface WikiPageProps {
  pageId: string
  pageUrl: string
  title: string
  subtitle?: string
  classification?: 'PUBLIC' | 'CLASSIFIED' | 'SECRET' | 'TOP_SECRET'
  breadcrumbs: { label: string; href?: string }[]
  children: React.ReactNode
}

export default function WikiPage({ 
  pageId, 
  pageUrl, 
  title, 
  subtitle, 
  classification = 'PUBLIC',
  breadcrumbs,
  children 
}: WikiPageProps) {
  const { userLevel, collectedClues, getLevelInfo } = usePermission()
  const [showPermissionPanel, setShowPermissionPanel] = useState(false)
  const [currentLevelInfo, setCurrentLevelInfo] = useState(getLevelInfo())

  useEffect(() => {
    setCurrentLevelInfo(getLevelInfo())
  }, [userLevel, getLevelInfo])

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

  const requiredLevel = getRequiredLevel(classification)
  const hasAccess = userLevel >= requiredLevel

  return (
    <ClueCollector pageId={pageId} pageUrl={pageUrl}>
      <div className="wiki-page">
        {/* 页面头部 */}
        <div className="mb-6 pb-4 border-b border-ind-border">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1">
              {/* 面包屑导航 */}
              <nav className="flex items-center gap-2 text-sm mb-3">
                {breadcrumbs.map((item, i) => (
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

              {/* 页面标题 */}
              <h1 className="font-display text-2xl md:text-3xl font-bold text-ind-white mb-2">
                {title}
              </h1>
              {subtitle && (
                <p className="text-ind-muted">{subtitle}</p>
              )}
            </div>

            {/* 分类和权限标签 */}
            <div className="flex items-center gap-2 flex-shrink-0">
              <span className={`px-2 py-1 text-xs font-mono border rounded-sm ${getClassificationColor(classification)}`}>
                {classification}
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
          <ClueTracker pageId={pageId} />
        </div>

        {/* 后台管理入口 */}
        {userLevel >= 4 && (
          <div className="mb-6">
            <div className="bg-ind-mid border border-ind-border rounded-sm p-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-ind-orange mb-1">后台管理</h3>
                  <p className="text-sm text-ind-gray">高级权限用户可以访问后台管理系统</p>
                </div>
                <div className="flex gap-2">
                  <a
                    href="/admin-control"
                    className="flex items-center gap-2 px-4 py-2 bg-ind-blue text-ind-white rounded-sm hover:bg-ind-blue/80 transition-colors"
                  >
                    <Database className="w-4 h-4" />
                    内容管理
                  </a>
                  <a
                    href="/admin"
                    className="flex items-center gap-2 px-4 py-2 bg-ind-green text-ind-white rounded-sm hover:bg-ind-green/80 transition-colors"
                  >
                    <Settings className="w-4 h-4" />
                    系统管理
                  </a>
                </div>
              </div>
            </div>
          </div>
        )}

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
          >
            {children}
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
              title="三日轮回" 
              description="受光照现象影响，时间以72小时为周期重复"
              requiredLevel={3}
            />
            <RelatedLink 
              href="/pjsp/wiki/factions/csa" 
              icon={Users} 
              title="联合航天局" 
              description="联合航天局（CSA）是人类太空探索的主要组织，负责月球和行星的探索和开发。"
              requiredLevel={1}
            />
            <RelatedLink 
              href="/pjsp/wiki/blackstone" 
              icon={Lock} 
              title="红石起源" 
              description="红石是月球背面的一处异常物体，其存在可能与时间异常有关。"
              requiredLevel={2}
            />
            <RelatedLink 
              href="/pjsp/gallery" 
              icon={BookOpen} 
              title="档案库" 
              description="档案库是项目空间的重要组成部分，用于存储和检索各种资料。"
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