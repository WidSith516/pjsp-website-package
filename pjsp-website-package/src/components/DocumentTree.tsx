import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Folder, FileText, ChevronRight, ChevronDown, Plus, 
  Edit, Trash2, Eye, EyeOff, Search, Filter, Tag,
  Shield, Lock, EyeOff as Secret, ShieldX as TopSecret
} from 'lucide-react'
import { supabase } from '../lib/supabase'
import { usePermission } from '../hooks/usePermission'

interface DocumentTreeProps {
  onSelectDocument?: (pageId: string) => void
  onCreateDocument?: () => void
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
  tags?: ContentTag[]
}

interface ContentTag {
  id: number
  tag_id: string
  tag_name: string
  tag_type: string
  display_style: any
  permission_requirements: any
  auto_update_rules: any
  is_active: boolean
}

export default function DocumentTree({ onSelectDocument, onCreateDocument }: DocumentTreeProps) {
  const { userLevel } = usePermission()
  const [pages, setPages] = useState<WikiPage[]>([])
  const [tags, setTags] = useState<ContentTag[]>([])
  const [expandedFolders, setExpandedFolders] = useState<string[]>(['所有文档'])
  const [searchTerm, setSearchTerm] = useState('')
  const [filterClassification, setFilterClassification] = useState<string>('all')
  const [filterTag, setFilterTag] = useState<string>('all')
  const [selectedPage, setSelectedPage] = useState<string>('')

  useEffect(() => {
    loadPages()
    loadTags()
  }, [])

  const loadPages = async () => {
    try {
      const { data, error } = await supabase
        .from('wiki_pages')
        .select('*')
        .order('updated_at', { ascending: false })

      if (data) {
        // 为每个页面加载关联的标签
        const pagesWithTags = await Promise.all(
          data.map(async (page) => {
            const { data: pageTags } = await supabase
              .from('page_tag_associations')
              .select(`
                tag_id,
                content_tags (
                  tag_id,
                  tag_name,
                  tag_type,
                  display_style
                )
              `)
              .eq('page_id', page.page_id)
              .eq('is_active', true)

            const tags = pageTags?.map(pt => pt.content_tags).filter(Boolean) || []
            return { ...page, tags }
          })
        )
        setPages(pagesWithTags)
      }
    } catch (error) {
      console.error('加载页面失败:', error)
    }
  }

  const loadTags = async () => {
    try {
      const { data, error } = await supabase
        .from('content_tags')
        .select('*')
        .eq('is_active', true)
        .order('tag_type, tag_name')

      if (data) {
        setTags(data)
      }
    } catch (error) {
      console.error('加载标签失败:', error)
    }
  }

  // 按分类组织文档
  const organizePagesByClassification = () => {
    const classifications = {
      'PUBLIC': { name: '公开档案', icon: FileText, color: 'text-ind-green', pages: [] as WikiPage[] },
      'CLASSIFIED': { name: '机密档案', icon: Lock, color: 'text-ind-blue', pages: [] as WikiPage[] },
      'SECRET': { name: '秘密档案', icon: Secret, color: 'text-ind-orange', pages: [] as WikiPage[] },
      'TOP_SECRET': { name: '绝密档案', icon: TopSecret, color: 'text-ind-red', pages: [] as WikiPage[] }
    }

    pages.forEach(page => {
      if (classifications[page.classification as keyof typeof classifications]) {
        classifications[page.classification as keyof typeof classifications].pages.push(page)
      }
    })

    return classifications
  }

  // 过滤和搜索
  const filteredPages = pages.filter(page => {
    const matchesSearch = page.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         page.page_id.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesClassification = filterClassification === 'all' || page.classification === filterClassification
    const matchesTag = filterTag === 'all' || page.tags?.some(tag => tag?.tag_id === filterTag)

    return matchesSearch && matchesClassification && matchesTag
  })

  // 渲染标签
  const renderTags = (pageTags: any[]) => {
    if (!pageTags || pageTags.length === 0) return null

    return (
      <div className="flex flex-wrap gap-1 mt-1">
        {pageTags.map((tag, index) => {
          if (!tag) return null
          const style = tag.display_style || {}
          return (
            <span
              key={index}
              className="px-1.5 py-0.5 text-xs rounded-sm border"
              style={{
                color: style.color || '#6b7280',
                backgroundColor: style.background || 'transparent',
                borderColor: style.border?.split(' ')[2] || '#374151'
              }}
            >
              {tag.tag_name}
            </span>
          )
        })}
      </div>
    )
  }

  // 渲染页面项
  const renderPageItem = (page: WikiPage) => {
    const canEdit = userLevel >= 4 || userLevel >= page.required_level + 1
    const hasAccess = userLevel >= page.required_level
    const isSelected = selectedPage === page.page_id

    return (
      <motion.div
        key={page.id}
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        className={`flex items-center gap-2 p-2 rounded-sm cursor-pointer transition-all ${
          isSelected 
            ? 'bg-ind-orange/20 border-l-2 border-ind-orange shadow-lg' 
            : 'hover:bg-ind-mid hover:shadow-sm'
        } ${!hasAccess ? 'opacity-50' : ''} ${page.is_active ? '' : 'opacity-30'}`}
        onClick={() => {
          if (hasAccess) {
            setSelectedPage(page.page_id)
            onSelectDocument?.(page.page_id)
          }
        }}
      >
        <FileText className={`w-4 h-4 flex-shrink-0 ${
          isSelected ? 'text-ind-orange' : 'text-ind-muted'
        }`} />
        
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className={`text-sm font-medium truncate ${
              isSelected ? 'text-ind-orange' : 'text-ind-white'
            }`}>
              {page.title}
            </span>
            {!hasAccess && <Lock className="w-3 h-3 text-ind-red flex-shrink-0" />}
            {!page.is_active && (
              <span className="text-xs bg-ind-red text-ind-white px-1.5 py-0.5 rounded">
                已禁用
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 text-xs text-ind-muted">
            <span>{page.page_id}</span>
            <span>•</span>
            <span>{new Date(page.updated_at).toLocaleDateString('zh-CN')}</span>
            <span>•</span>
            <span className={`px-1 py-0.5 rounded text-xs ${
              page.classification === 'PUBLIC' ? 'bg-green-500/20 text-green-400' :
              page.classification === 'CLASSIFIED' ? 'bg-blue-500/20 text-blue-400' :
              page.classification === 'SECRET' ? 'bg-orange-500/20 text-orange-400' :
              'bg-red-500/20 text-red-400'
            }`}>
              {page.classification}
            </span>
          </div>
          {renderTags(page.tags)}
        </div>

        {canEdit && (
          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <button
              onClick={(e) => {
                e.stopPropagation()
                // 快速编辑标题
                const newTitle = prompt('编辑标题:', page.title)
                if (newTitle && newTitle !== page.title) {
                  updatePageTitle(page.page_id, newTitle)
                }
              }}
              className="p-1 hover:bg-ind-blue rounded-sm"
              title="编辑标题"
            >
              <Edit className="w-3 h-3" />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation()
                togglePageStatus(page.id, !page.is_active)
              }}
              className={`p-1 rounded-sm ${
                page.is_active 
                  ? 'hover:bg-ind-orange text-ind-orange' 
                  : 'hover:bg-ind-green text-ind-green'
              }`}
              title={page.is_active ? '禁用页面' : '启用页面'}
            >
              {page.is_active ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation()
                if (confirm('确定要删除此文档吗？此操作不可恢复。')) {
                  deletePage(page.id)
                }
              }}
              className="p-1 hover:bg-ind-red rounded-sm"
              title="删除文档"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
        )}
      </motion.div>
    )
  }

  // 更新页面标题
  const updatePageTitle = async (pageId: string, newTitle: string) => {
    try {
      const { error } = await supabase
        .from('wiki_pages')
        .update({ 
          title: newTitle,
          updated_at: new Date().toISOString()
        })
        .eq('page_id', pageId)

      if (!error) {
        loadPages() // 重新加载页面列表
      }
    } catch (error) {
      console.error('更新标题失败:', error)
    }
  }

  // 切换页面状态
  const togglePageStatus = async (pageId: number, isActive: boolean) => {
    try {
      const { error } = await supabase
        .from('wiki_pages')
        .update({ is_active: isActive })
        .eq('id', pageId)

      if (!error) {
        loadPages()
      }
    } catch (error) {
      console.error('切换页面状态失败:', error)
    }
  }

  // 删除页面
  const deletePage = async (pageId: number) => {
    try {
      const { error } = await supabase
        .from('wiki_pages')
        .delete()
        .eq('id', pageId)

      if (!error) {
        loadPages()
        if (selectedPage) {
          setSelectedPage('')
        }
      }
    } catch (error) {
      console.error('删除页面失败:', error)
    }
  }

  // 批量操作
  const handleBatchOperation = async (operation: string) => {
    const selectedPages = pages.filter(page => page.is_active)
    
    if (selectedPages.length === 0) {
      alert('请选择要操作的文档')
      return
    }

    if (operation === 'disable') {
      for (const page of selectedPages) {
        await togglePageStatus(page.id, false)
      }
    } else if (operation === 'enable') {
      for (const page of selectedPages) {
        await togglePageStatus(page.id, true)
      }
    }
    
    loadPages()
  }

  const classifications = organizePagesByClassification()

  return (
    <div className="document-tree h-full flex flex-col group">
      {/* 头部操作栏 */}
      <div className="p-4 border-b border-ind-border">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-bold text-ind-white">文档管理</h2>
          <div className="flex items-center gap-2">
            {/* 批量操作按钮 */}
            <div className="hidden group-hover:flex items-center gap-1">
              <button
                onClick={() => handleBatchOperation('disable')}
                className="p-1.5 hover:bg-ind-orange text-ind-muted hover:text-ind-black rounded-sm transition-colors"
                title="批量禁用"
              >
                <EyeOff className="w-3 h-3" />
              </button>
              <button
                onClick={() => handleBatchOperation('enable')}
                className="p-1.5 hover:bg-ind-green text-ind-muted hover:text-ind-black rounded-sm transition-colors"
                title="批量启用"
              >
                <Eye className="w-3 h-3" />
              </button>
            </div>
            <button
              onClick={onCreateDocument}
              className="flex items-center gap-2 px-3 py-1.5 bg-ind-orange text-ind-black rounded-sm hover:bg-ind-orange/80 transition-colors text-sm"
            >
              <Plus className="w-4 h-4" />
              新建文档
            </button>
          </div>
        </div>

        {/* 搜索和过滤 */}
        <div className="space-y-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-ind-muted" />
            <input
              type="text"
              placeholder="搜索文档..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-ind-dark border border-ind-border rounded-sm text-ind-white placeholder-ind-muted text-sm"
            />
          </div>

          <div className="flex gap-2">
            <select
              value={filterClassification}
              onChange={(e) => setFilterClassification(e.target.value)}
              className="flex-1 px-3 py-2 bg-ind-dark border border-ind-border rounded-sm text-ind-white text-sm"
            >
              <option value="all">所有分类</option>
              <option value="PUBLIC">公开</option>
              <option value="CLASSIFIED">机密</option>
              <option value="SECRET">秘密</option>
              <option value="TOP_SECRET">绝密</option>
            </select>

            <select
              value={filterTag}
              onChange={(e) => setFilterTag(e.target.value)}
              className="flex-1 px-3 py-2 bg-ind-dark border border-ind-border rounded-sm text-ind-white text-sm"
            >
              <option value="all">所有标签</option>
              {tags.map(tag => (
                <option key={tag.id} value={tag.tag_id}>
                  {tag.tag_name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* 文档列表 */}
      <div className="flex-1 overflow-y-auto p-2">
        {filteredPages.length === 0 ? (
          <div className="text-center py-8 text-ind-muted">
            <FileText className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p>暂无文档</p>
            <p className="text-xs mt-1">点击"新建文档"创建第一个文档</p>
          </div>
        ) : (
          <div className="space-y-1">
            {/* 按分类分组显示 */}
            {Object.entries(classifications).map(([key, category]) => {
              if (category.pages.length === 0) return null
              
              return (
                <div key={key} className="mb-4">
                  <div className="flex items-center gap-2 px-2 py-1 text-xs font-medium text-ind-muted uppercase tracking-wider">
                    <category.icon className="w-3 h-3" />
                    {category.name} ({category.pages.length})
                  </div>
                  <div className="space-y-1">
                    {category.pages.map(page => renderPageItem(page))}
                  </div>
                </div>
              )
            })}
            
            {/* 如果没有按分类过滤，显示所有文档 */}
            {filterClassification === 'all' && (
              <div className="space-y-1">
                {filteredPages.map(page => renderPageItem(page))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* 统计信息 */}
      <div className="p-3 border-t border-ind-border bg-ind-mid">
        <div className="flex items-center justify-between text-xs text-ind-muted">
          <span>总计: {pages.length} 个文档</span>
          <span>当前: {filteredPages.length} 个</span>
        </div>
      </div>
    </div>
  )
}
