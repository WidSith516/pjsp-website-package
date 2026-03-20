import { useState, useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import { useAuth } from '../hooks/useAuth'
import { usePermission } from '../hooks/usePermission'
import { api } from '../lib/api'
import { 
  BookOpen, Search, Settings, Plus, Edit, Eye, Lock, 
  Users, Folder, FileText, ChevronDown, ChevronRight,
  Database, Shield, AlertTriangle, CheckCircle, X
} from 'lucide-react'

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

interface WikiCategory {
  id: string
  name: string
  pages: WikiPage[]
  children?: WikiCategory[]
}

export default function WikiManager() {
  const { user, isAuthenticated, guestMode } = useAuth()
  const { userLevel } = usePermission()
  const createFormRef = useRef<HTMLDivElement | null>(null)
  const [wikiPages, setWikiPages] = useState<WikiPage[]>([])
  const [selectedPage, setSelectedPage] = useState<WikiPage | null>(null)
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set(['overview']))
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [editingPage, setEditingPage] = useState<WikiPage | null>(null)
  const [formData, setFormData] = useState({
    page_id: '',
    title: '',
    subtitle: '',
    content: '',
    classification: 'PUBLIC',
    required_level: 1
  })

  useEffect(() => {
    if ((isAuthenticated || guestMode) && userLevel >= 4) {
      loadWikiPages()
    }
  }, [isAuthenticated, guestMode, userLevel])

  const loadWikiPages = async () => {
    try {
      const data = await api.get<WikiPage[]>('/wiki/pages')
      setWikiPages(data)
    } catch (error) {
      console.error('Error loading wiki pages:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleCreatePage = async () => {
    try {
      await api.post('/wiki/pages', {
        page_id: formData.page_id,
        title: formData.title,
        subtitle: formData.subtitle,
        content: formData.content,
        classification: formData.classification,
        required_level: formData.required_level,
        breadcrumbs: [],
        is_active: true,
      })
      setShowCreateForm(false)
      resetForm()
      loadWikiPages()
    } catch (error) {
      console.error('Error creating page:', error)
    }
  }

  const handleUpdatePage = async () => {
    if (!editingPage) return

    try {
      await api.put(`/wiki/pages/${editingPage.id}`, {
        title: formData.title,
        subtitle: formData.subtitle,
        content: formData.content,
        classification: formData.classification,
        required_level: formData.required_level,
      })
      setEditingPage(null)
      resetForm()
      loadWikiPages()
    } catch (error) {
      console.error('Error updating page:', error)
    }
  }

  const handleDeletePage = async (pageId: number) => {
    if (!confirm('确定要删除此页面吗？')) return

    try {
      await api.delete(`/wiki/pages/${pageId}`)
      if (selectedPage?.id === pageId) {
        setSelectedPage(null)
      }
      
      loadWikiPages()
    } catch (error) {
      console.error('Error deleting page:', error)
    }
  }

  const resetForm = () => {
    setFormData({
      page_id: '',
      title: '',
      subtitle: '',
      content: '',
      classification: 'PUBLIC',
      required_level: 1
    })
  }

  const getClassificationColor = (level: string) => {
    switch (level) {
      case 'PUBLIC': return 'text-ind-green border-ind-green bg-green-900/20'
      case 'CLASSIFIED': return 'text-ind-blue border-ind-blue bg-blue-900/20'
      case 'SECRET': return 'text-ind-orange border-ind-orange bg-orange-900/20'
      case 'TOP_SECRET': return 'text-ind-red border-red-500 bg-red-900/20'
      default: return 'text-ind-muted border-ind-border bg-gray-900/20'
    }
  }

  const scrollToCreateForm = () => {
    setShowCreateForm(true)
    setTimeout(() => {
      createFormRef.current?.scrollIntoView({ behavior: 'smooth' })
    }, 120)
  }

  const getClassificationLabel = (level: string) => {
    switch (level) {
      case 'PUBLIC': return '公开'
      case 'CLASSIFIED': return '机密'
      case 'SECRET': return '绝密'
      case 'TOP_SECRET': return '特密'
      default: return '未知'
    }
  }

  const getRequiredLevelText = (level: number) => {
    switch (level) {
      case 1: return '访客'
      case 2: return '实习生'
      case 3: return '探险员'
      case 4: return '技术员'
      case 5: return '工程师'
      default: return '未知'
    }
  }

  const filteredPages = wikiPages.filter(page =>
    page.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    page.content.toLowerCase().includes(searchTerm.toLowerCase())
  )

  // 构建层级结构
  const buildCategoryStructure = () => {
    const categories: Record<string, WikiPage[]> = {
      'overview': [],
      'arg-archives': [],
      'system-tools': [],
      'research': []
    }

    filteredPages.forEach(page => {
      const pageId = page.page_id.toLowerCase()
      if (pageId.includes('space-history') || pageId.includes('personnel') || pageId.includes('technology')) {
        categories['overview'].push(page)
      } else if (pageId.includes('blackstone') || pageId.includes('experiments') || pageId.includes('classified')) {
        categories['arg-archives'].push(page)
      } else if (pageId.includes('terminal') || pageId.includes('admin') || pageId.includes('control')) {
        categories['system-tools'].push(page)
      } else {
        categories['research'].push(page)
      }
    })

    return categories
  }

  const categories = buildCategoryStructure()

  if (!isAuthenticated && !guestMode) {
    return (
      <div className="min-h-screen bg-ind-black text-ind-white p-6 flex items-center justify-center">
        <div className="text-center">
          <Lock className="w-16 h-16 mx-auto mb-4 text-ind-red opacity-50" />
          <h1 className="text-2xl font-bold text-ind-red mb-2">需要登录</h1>
          <p className="text-ind-gray">请先登录或使用游客入口访问</p>
        </div>
      </div>
    )
  }
  if (userLevel < 4) {
    return (
      <div className="min-h-screen bg-ind-black text-ind-white p-6 flex items-center justify-center">
        <div className="text-center">
          <Lock className="w-16 h-16 mx-auto mb-4 text-ind-red opacity-50" />
          <h1 className="text-2xl font-bold text-ind-red mb-2">权限不足</h1>
          <p className="text-ind-gray">需要权限等级 4+ 才能访问Wiki管理功能</p>
        </div>
      </div>
    )
  }

  return (
    <div className="h-screen bg-ind-black text-ind-white flex">
      {/* 左侧导航栏 */}
      <div className="w-80 bg-ind-dark border-r border-ind-border flex flex-col">
        {/* 标题栏 */}
        <div className="p-4 border-b border-ind-border">
          <div className="flex items-center gap-2 mb-3">
            <BookOpen className="w-5 h-5 text-ind-orange" />
            <span className="font-display font-bold text-lg">Wiki管理</span>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-ind-muted" />
            <input
              type="text"
              placeholder="搜索页面..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-ind-black border border-ind-border rounded-sm text-sm text-ind-white placeholder-ind-muted focus:border-ind-orange focus:outline-none"
            />
          </div>
        </div>

        {/* 导航内容 */}
        <div className="flex-1 overflow-y-auto p-2">
          {Object.entries(categories).map(([categoryId, pages]) => (
            <div key={categoryId} className="mb-4">
              <button
                onClick={() => {
                  const newExpanded = new Set(expandedCategories)
                  if (newExpanded.has(categoryId)) {
                    newExpanded.delete(categoryId)
                  } else {
                    newExpanded.add(categoryId)
                  }
                  setExpandedCategories(newExpanded)
                }}
                className="w-full flex items-center justify-between p-2 text-left hover:bg-ind-border rounded-sm transition-colors"
              >
                <span className="text-sm font-mono text-ind-gray">
                  {categoryId === 'overview' && '概览'}
                  {categoryId === 'arg-archives' && 'ARG档案库'}
                  {categoryId === 'system-tools' && '系统工具'}
                  {categoryId === 'research' && '研究资料'}
                </span>
                {expandedCategories.has(categoryId) ? (
                  <ChevronDown className="w-4 h-4 text-ind-muted" />
                ) : (
                  <ChevronRight className="w-4 h-4 text-ind-muted" />
                )}
              </button>
              
              {expandedCategories.has(categoryId) && (
                <div className="ml-4 mt-2 space-y-1">
                  {pages.map((page) => (
                    <motion.div
                      key={page.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      className={`p-2 rounded-sm cursor-pointer transition-colors ${
                        selectedPage?.id === page.id
                          ? 'bg-ind-orange text-ind-black'
                          : 'hover:bg-ind-border text-ind-gray'
                      }`}
                      onClick={() => setSelectedPage(page)}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <FileText className="w-3 h-3" />
                          <span className="text-sm font-medium truncate">{page.title}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <span className={`text-xs px-1 py-0.5 rounded ${getClassificationColor(page.classification)}`}>
                            {page.classification}
                          </span>
                          {page.is_active ? (
                            <CheckCircle className="w-3 h-3 text-ind-green" />
                          ) : (
                            <AlertTriangle className="w-3 h-3 text-ind-red" />
                          )}
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* 底部操作栏 */}
        <div className="p-4 border-t border-ind-border">
          <button
            onClick={() => setShowCreateForm(true)}
            className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-ind-orange text-ind-black rounded-sm hover:bg-ind-orange/80 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>新建页面</span>
          </button>
        </div>
      </div>

      {/* 右侧内容区 */}
      <div className="flex-1 flex flex-col">
        <div className="flex items-center justify-between mb-4 px-6 pt-4">
          <h1 className="text-2xl font-bold text-ind-white">Wiki 管理</h1>
          <button
            type="button"
            onClick={scrollToCreateForm}
            className="px-4 py-2 bg-ind-orange text-ind-black rounded-sm hover:bg-ind-orange/80 text-sm font-mono transition-colors"
          >
            新增 Wiki 页面
          </button>
        </div>
        {selectedPage ? (
          <>
            {/* 页面头部 */}
            <div className="p-6 border-b border-ind-border">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h1 className="text-2xl font-bold text-ind-white mb-2">
                    {selectedPage.title}
                  </h1>
                  {selectedPage.subtitle && (
                    <p className="text-ind-muted mb-3">{selectedPage.subtitle}</p>
                  )}
                  <div className="flex items-center gap-3">
                    <span className={`px-2 py-1 text-xs font-mono border rounded-sm ${getClassificationColor(selectedPage.classification)}`}>
                      {selectedPage.classification}
                    </span>
                    <span className="text-xs text-ind-muted">
                      需要权限: {getRequiredLevelText(selectedPage.required_level)}
                    </span>
                    <span className="text-xs text-ind-muted">
                      最后更新: {new Date(selectedPage.updated_at).toLocaleDateString('zh-CN')}
                    </span>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      setEditingPage(selectedPage)
                      setFormData({
                        page_id: selectedPage.page_id,
                        title: selectedPage.title,
                        subtitle: selectedPage.subtitle || '',
                        content: selectedPage.content,
                        classification: selectedPage.classification,
                        required_level: selectedPage.required_level
                      })
                    }}
                    className="p-2 bg-ind-blue text-ind-white rounded-sm hover:bg-ind-blue/80 transition-colors"
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDeletePage(selectedPage.id)}
                    className="p-2 bg-ind-red text-ind-white rounded-sm hover:bg-ind-red/80 transition-colors"
                  >
                    <Settings className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* 页面内容 */}
            <div className="flex-1 p-6 overflow-y-auto">
              <div className="prose prose-invert max-w-none">
                <pre className="whitespace-pre-wrap text-ind-gray leading-relaxed">
                  {selectedPage.content}
                </pre>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <BookOpen className="w-16 h-16 mx-auto mb-4 text-ind-muted opacity-50" />
              <h2 className="text-xl font-bold text-ind-white mb-2">选择页面进行编辑</h2>
              <p className="text-ind-muted">从左侧导航栏中选择一个Wiki页面开始编辑</p>
            </div>
          </div>
        )}
      </div>

      {/* 创建/编辑页面模态框 */}
      {(showCreateForm || editingPage) && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <motion.div
            ref={createFormRef}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-ind-dark border border-ind-border rounded-sm p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto"
          >
            <h2 className="text-xl font-bold text-ind-orange mb-4">
              {editingPage ? '编辑页面' : '创建新页面'}
            </h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm text-ind-gray mb-2">页面ID</label>
                <input
                  type="text"
                  value={formData.page_id}
                  onChange={(e) => setFormData({...formData, page_id: e.target.value})}
                  className="w-full p-2 bg-ind-black border border-ind-border rounded-sm text-ind-white"
                  placeholder="space-history"
                  disabled={!!editingPage}
                />
              </div>

              <div>
                <label className="block text-sm text-ind-gray mb-2">标题</label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({...formData, title: e.target.value})}
                  className="w-full p-2 bg-ind-black border border-ind-border rounded-sm text-ind-white"
                  placeholder="页面标题"
                />
              </div>

              <div>
                <label className="block text-sm text-ind-gray mb-2">副标题</label>
                <input
                  type="text"
                  value={formData.subtitle}
                  onChange={(e) => setFormData({...formData, subtitle: e.target.value})}
                  className="w-full p-2 bg-ind-black border border-ind-border rounded-sm text-ind-white"
                  placeholder="页面副标题（可选）"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-ind-gray mb-2">分类</label>
                  <select
                    value={formData.classification}
                    onChange={(e) => setFormData({...formData, classification: e.target.value})}
                    className="w-full p-2 bg-ind-black border border-ind-border rounded-sm text-ind-white"
                  >
                    <option value="PUBLIC">公开</option>
                    <option value="CLASSIFIED">机密</option>
                    <option value="SECRET">绝密</option>
                    <option value="TOP_SECRET">特密</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm text-ind-gray mb-2">所需权限</label>
                  <select
                    value={formData.required_level}
                    onChange={(e) => setFormData({...formData, required_level: parseInt(e.target.value)})}
                    className="w-full p-2 bg-ind-black border border-ind-border rounded-sm text-ind-white"
                  >
                    <option value={1}>访客</option>
                    <option value={2}>实习生</option>
                    <option value={3}>探险员</option>
                    <option value={4}>技术员</option>
                    <option value={5}>工程师</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm text-ind-gray mb-2">内容</label>
                <textarea
                  value={formData.content}
                  onChange={(e) => setFormData({...formData, content: e.target.value})}
                  className="w-full p-2 bg-ind-black border border-ind-border rounded-sm text-ind-white h-64"
                  placeholder="页面内容..."
                />
              </div>
            </div>

            <div className="flex gap-2 mt-6">
              <button
                onClick={editingPage ? handleUpdatePage : handleCreatePage}
                className="flex items-center gap-2 px-4 py-2 bg-ind-green text-ind-black rounded-sm hover:bg-ind-green/80 transition-colors"
              >
                <CheckCircle className="w-4 h-4" />
                {editingPage ? '更新' : '创建'}
              </button>
              <button
                onClick={() => {
                  setShowCreateForm(false)
                  setEditingPage(null)
                  resetForm()
                }}
                className="flex items-center gap-2 px-4 py-2 bg-ind-red text-ind-white rounded-sm hover:bg-ind-red/80 transition-colors"
              >
                <X className="w-4 h-4" />
                取消
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  )
}
