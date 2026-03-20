import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { supabase } from '../lib/supabase'
import { Settings, Plus, Edit, Trash2, Save, X, Eye, EyeOff, Search, Monitor, Users, Lock, Database, FileText, BookOpen } from 'lucide-react'
import RichTextEditor from '../components/RichTextEditor'
import DocumentTree from '../components/DocumentTree'
import WikiManager from '../components/WikiManager'

interface AdminControlPanelProps {}

interface ContentConfig {
  id: number
  page_id: string
  element_id: string
  control_type: string
  original_content: string
  hover_content: string
  color_change: string
  hyperlink_url: string
  is_active: boolean
  created_at: string
}

interface ClueConfig {
  clue_index: string
  clue_name: string
  clue_description: string
  content_type: string
  content_value: string
  page_url: string
  position_data: any
}

interface PermissionConfig {
  target_level: number
  required_clue_count: number
  command: string
  success_message: string
  requirements: string[]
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

export default function AdminControlPanel({}: AdminControlPanelProps) {
  const [activeTab, setActiveTab] = useState('wiki')
  const [contentConfigs, setContentConfigs] = useState<ContentConfig[]>([])
  const [clueConfigs, setClueConfigs] = useState<ClueConfig[]>([])
  const [permissionConfigs, setPermissionConfigs] = useState<PermissionConfig[]>([])
  const [wikiPages, setWikiPages] = useState<WikiPage[]>([])
  const [systemStats, setSystemStats] = useState({
    totalUsers: 0,
    activeSessions: 0,
    totalClues: 0,
    collectedClues: 0,
    permissionUpgrades: 0
  })
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [showClueForm, setShowClueForm] = useState(false)
  const [editingClue, setEditingClue] = useState<ClueConfig | null>(null)
  const [showWikiForm, setShowWikiForm] = useState(false)
  const [editingWikiPage, setEditingWikiPage] = useState<WikiPage | null>(null)
  const [selectedDocument, setSelectedDocument] = useState<string>('')
  const [showDocumentTree, setShowDocumentTree] = useState(true)
  const [formData, setFormData] = useState({
    page_id: '',
    element_id: '',
    control_type: 'hover_text',
    original_content: '',
    hover_content: '',
    color_change: '#ff6600',
    hyperlink_url: ''
  })
  const [clueFormData, setClueFormData] = useState({
    clue_index: '',
    clue_name: '',
    clue_description: '',
    content_type: 'year',
    content_value: '',
    page_url: ''
  })
  const [wikiFormData, setWikiFormData] = useState({
    page_id: '',
    page_url: '',
    title: '',
    subtitle: '',
    content: '',
    classification: 'PUBLIC',
    breadcrumbs: '',
    required_level: 1
  })

  useEffect(() => {
    loadAllData()
  }, [])

  const loadAllData = async () => {
    await Promise.all([
      loadContentConfigs(),
      loadClueConfigs(),
      loadPermissionConfigs(),
      loadWikiPages(),
      loadSystemStats()
    ])
  }

  const loadContentConfigs = async () => {
    try {
      const { data, error } = await supabase
        .from('dynamic_content')
        .select('*')
        .order('created_at', { ascending: false })

      if (data && !error) {
        setContentConfigs(data)
      }
    } catch (error) {
      console.error('Error loading content configs:', error)
    }
  }

  const loadWikiPages = async () => {
    try {
      const { data, error } = await supabase
        .from('wiki_pages')
        .select('*')
        .order('updated_at', { ascending: false })

      if (data && !error) {
        setWikiPages(data)
      }
    } catch (error) {
      console.error('Error loading wiki pages:', error)
    }
  }

  const loadClueConfigs = async () => {
    try {
      const { data, error } = await supabase
        .from('clue_tracking')
        .select('*')
        .is('session_id', null)
        .order('clue_index')

      if (data && !error) {
        setClueConfigs(data)
      }
    } catch (error) {
      console.error('Error loading clue configs:', error)
    }
  }

  const loadPermissionConfigs = async () => {
    // 模拟权限配置数据
    setPermissionConfigs([
      {
        target_level: 2,
        required_clue_count: 3,
        command: 'UPGRADE_PERMISSION',
        success_message: '权限升级成功！您现在可以访问分类级别的档案。',
        requirements: ['收集3个线索', '完成初步接触']
      },
      {
        target_level: 3,
        required_clue_count: 6,
        command: 'OVERRIDE_SECURITY',
        success_message: '高级权限解锁！您现在可以访问机密级别的档案。',
        requirements: ['收集6个线索', '分析月球数据', '检测异常读数']
      },
      {
        target_level: 4,
        required_clue_count: 10,
        command: 'TECHNICAL_CLEARANCE',
        success_message: '技术权限已激活！您现在可以访问绝密级别的档案。',
        requirements: ['收集10个线索', '校准色光仪', '分析红石频率']
      },
      {
        target_level: 5,
        required_clue_count: 15,
        command: 'MASTER_OVERRIDE',
        success_message: '系统管理员权限已授予！您现在可以访问所有核心机密。',
        requirements: ['收集15个线索', '解密最终加密', '理解时间循环核心']
      }
    ])
  }

  const loadSystemStats = async () => {
    try {
      // 获取用户统计
      const { count: userCount } = await supabase
        .from('user_permission_levels')
        .select('*', { count: 'exact', head: true })

      // 获取活跃会话（最近24小时）
      const yesterday = new Date()
      yesterday.setDate(yesterday.getDate() - 1)
      
      const { count: activeCount } = await supabase
        .from('player_logs')
        .select('*', { count: 'exact', head: true })
        .gte('created_at', yesterday.toISOString())

      // 获取线索统计
      const { count: totalClues } = await supabase
        .from('clue_tracking')
        .select('*', { count: 'exact', head: true })
        .is('session_id', null)

      const { count: collectedClues } = await supabase
        .from('clue_tracking')
        .select('*', { count: 'exact', head: true })
        .not('session_id', 'is', null)
        .eq('is_unlocked', true)

      // 获取权限升级统计
      const { count: upgradeCount } = await supabase
        .from('permission_upgrade_logs')
        .select('*', { count: 'exact', head: true })

      setSystemStats({
        totalUsers: userCount || 0,
        activeSessions: activeCount || 0,
        totalClues: totalClues || 0,
        collectedClues: collectedClues || 0,
        permissionUpgrades: upgradeCount || 0
      })
    } catch (error) {
      console.error('Error loading system stats:', error)
    }
  }

  const handleCreateContent = async () => {
    try {
      const { error } = await supabase
        .from('dynamic_content')
        .insert({
          page_id: formData.page_id,
          element_id: formData.element_id,
          content_type: formData.control_type,
          original_content: formData.original_content,
          hover_content: formData.hover_content,
          color_change: formData.color_change,
          hyperlink_url: formData.hyperlink_url,
          is_active: true
        })

      if (!error) {
        setShowCreateForm(false)
        resetForm()
        loadContentConfigs()
      }
    } catch (error) {
      console.error('Error creating content config:', error)
    }
  }

  const handleToggleContent = async (id: number, isActive: boolean) => {
    try {
      const { error } = await supabase
        .from('dynamic_content')
        .update({ is_active: !isActive })
        .eq('id', id)

      if (!error) {
        loadContentConfigs()
      }
    } catch (error) {
      console.error('Error toggling content:', error)
    }
  }

  const resetForm = () => {
    setFormData({
      page_id: '',
      element_id: '',
      control_type: 'hover_text',
      original_content: '',
      hover_content: '',
      color_change: '#ff6600',
      hyperlink_url: ''
    })
  }

  const resetClueForm = () => {
    setClueFormData({
      clue_index: '',
      clue_name: '',
      clue_description: '',
      content_type: 'year',
      content_value: '',
      page_url: ''
    })
    setEditingClue(null)
  }

  const resetWikiForm = () => {
    setWikiFormData({
      page_id: '',
      page_url: '',
      title: '',
      subtitle: '',
      content: '',
      classification: 'PUBLIC',
      breadcrumbs: '',
      required_level: 1
    })
    setEditingWikiPage(null)
  }

  const handleCreateClue = async () => {
    try {
      const { error } = await supabase
        .from('clue_tracking')
        .insert({
          clue_index: clueFormData.clue_index,
          clue_name: clueFormData.clue_name,
          clue_description: clueFormData.clue_description,
          content_type: clueFormData.content_type,
          content_value: clueFormData.content_value,
          page_url: clueFormData.page_url,
          is_unlocked: false
        })

      if (!error) {
        setShowClueForm(false)
        resetClueForm()
        loadClueConfigs()
      }
    } catch (error) {
      console.error('Error creating clue:', error)
    }
  }

  const handleEditClue = async (clue: ClueConfig) => {
    setEditingClue(clue)
    setClueFormData({
      clue_index: clue.clue_index,
      clue_name: clue.clue_name,
      clue_description: clue.clue_description,
      content_type: clue.content_type,
      content_value: clue.content_value,
      page_url: clue.page_url
    })
    setShowClueForm(true)
  }

  const handleUpdateClue = async () => {
    if (!editingClue) return

    try {
      const { error } = await supabase
        .from('clue_tracking')
        .update({
          clue_name: clueFormData.clue_name,
          clue_description: clueFormData.clue_description,
          content_type: clueFormData.content_type,
          content_value: clueFormData.content_value,
          page_url: clueFormData.page_url
        })
        .eq('clue_index', editingClue.clue_index)

      if (!error) {
        setShowClueForm(false)
        resetClueForm()
        loadClueConfigs()
      }
    } catch (error) {
      console.error('Error updating clue:', error)
    }
  }

  const handleDeleteClue = async (clueIndex: string) => {
    if (!confirm(`确定要删除线索 ${clueIndex} 吗？`)) return

    try {
      const { error } = await supabase
        .from('clue_tracking')
        .delete()
        .eq('clue_index', clueIndex)

      if (!error) {
        loadClueConfigs()
      }
    } catch (error) {
      console.error('Error deleting clue:', error)
    }
  }

  const handleCreateWikiPage = async () => {
    try {
      const breadcrumbsArray = wikiFormData.breadcrumbs ? 
        JSON.parse(wikiFormData.breadcrumbs) : []

      const { error } = await supabase
        .from('wiki_pages')
        .insert({
          page_id: wikiFormData.page_id,
          page_url: wikiFormData.page_url,
          title: wikiFormData.title,
          subtitle: wikiFormData.subtitle,
          content: wikiFormData.content,
          classification: wikiFormData.classification,
          breadcrumbs: breadcrumbsArray,
          required_level: wikiFormData.required_level,
          is_active: true
        })

      if (!error) {
        setShowWikiForm(false)
        resetWikiForm()
        loadWikiPages()
      }
    } catch (error) {
      console.error('Error creating wiki page:', error)
    }
  }

  const handleEditWikiPage = (page: WikiPage) => {
    setEditingWikiPage(page)
    setWikiFormData({
      page_id: page.page_id,
      page_url: page.page_url,
      title: page.title,
      subtitle: page.subtitle || '',
      content: page.content,
      classification: page.classification,
      breadcrumbs: JSON.stringify(page.breadcrumbs, null, 2),
      required_level: page.required_level
    })
    setShowWikiForm(true)
  }

  const handleUpdateWikiPage = async () => {
    if (!editingWikiPage) return

    try {
      const breadcrumbsArray = wikiFormData.breadcrumbs ? 
        JSON.parse(wikiFormData.breadcrumbs) : []

      const { error } = await supabase
        .from('wiki_pages')
        .update({
          title: wikiFormData.title,
          subtitle: wikiFormData.subtitle,
          content: wikiFormData.content,
          classification: wikiFormData.classification,
          breadcrumbs: breadcrumbsArray,
          required_level: wikiFormData.required_level,
          updated_at: new Date().toISOString()
        })
        .eq('id', editingWikiPage.id)

      if (!error) {
        setShowWikiForm(false)
        resetWikiForm()
        loadWikiPages()
      }
    } catch (error) {
      console.error('Error updating wiki page:', error)
    }
  }

  const handleDeleteWikiPage = async (pageId: number) => {
    if (!confirm('确定要删除此Wiki页面吗？')) return

    try {
      const { error } = await supabase
        .from('wiki_pages')
        .delete()
        .eq('id', pageId)

      if (!error) {
        loadWikiPages()
      }
    } catch (error) {
      console.error('Error deleting wiki page:', error)
    }
  }

  const handleToggleWikiPage = async (id: number, isActive: boolean) => {
    try {
      const { error } = await supabase
        .from('wiki_pages')
        .update({ is_active: !isActive })
        .eq('id', id)

      if (!error) {
        loadWikiPages()
      }
    } catch (error) {
      console.error('Error toggling wiki page:', error)
    }
  }

  const getControlTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      hover_text: '悬停文本',
      color_change: '颜色变化',
      hyperlink: '超链接',
      hover_clue: '线索悬停',
      terminal_input: '终端输入'
    }
    return labels[type] || type
  }

  const getClueTypeIcon = (type: string) => {
    const icons: Record<string, string> = {
      year: '📅',
      code: '🔢',
      name: '🏢',
      location: '📍',
      document: '📄',
      experiment: '🧪',
      secret: '🔒',
      protocol: '⚡',
      password: '🔑',
      admin_code: '👑'
    }
    return icons[type] || '🔍'
  }

  return (
    <div className="min-h-screen bg-ind-black text-ind-white p-6">
      <div className="max-w-7xl mx-auto">
        {/* 标题 */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="font-display text-3xl font-bold text-ind-orange mb-2 flex items-center gap-3">
                <Settings className="w-8 h-8" />
                后台管理系统
              </h1>
              <p className="text-ind-gray">配置动态内容、管理线索、控制权限和监控系统状态</p>
            </div>
            <div className="flex gap-2">
              <a
                href="/admin"
                className="flex items-center gap-2 px-4 py-2 bg-ind-blue text-ind-white rounded-sm hover:bg-ind-blue/80 transition-colors"
              >
                <Database className="w-4 h-4" />
                系统管理
              </a>
              <a
                href="/pjsp"
                className="flex items-center gap-2 px-4 py-2 bg-ind-orange text-ind-black rounded-sm hover:bg-ind-orange/80 transition-colors"
              >
                <BookOpen className="w-4 h-4" />
                返回内部系统
              </a>
            </div>
          </div>
        </div>

        {/* 系统状态概览 */}
        <div className="grid md:grid-cols-5 gap-4 mb-8">
          <div className="bg-ind-dark border border-ind-border rounded-sm p-4">
            <div className="flex items-center gap-2 mb-2">
              <Users className="w-5 h-5 text-ind-blue" />
              <span className="text-sm text-ind-gray">总用户数</span>
            </div>
            <div className="text-2xl font-bold text-ind-white">{systemStats.totalUsers}</div>
          </div>
          <div className="bg-ind-dark border border-ind-border rounded-sm p-4">
            <div className="flex items-center gap-2 mb-2">
              <Monitor className="w-5 h-5 text-ind-green" />
              <span className="text-sm text-ind-gray">活跃会话</span>
            </div>
            <div className="text-2xl font-bold text-ind-white">{systemStats.activeSessions}</div>
          </div>
          <div className="bg-ind-dark border border-ind-border rounded-sm p-4">
            <div className="flex items-center gap-2 mb-2">
              <Search className="w-5 h-5 text-ind-orange" />
              <span className="text-sm text-ind-gray">总线索数</span>
            </div>
            <div className="text-2xl font-bold text-ind-white">{systemStats.totalClues}</div>
          </div>
          <div className="bg-ind-dark border border-ind-border rounded-sm p-4">
            <div className="flex items-center gap-2 mb-2">
              <Eye className="w-5 h-5 text-ind-purple" />
              <span className="text-sm text-ind-gray">已收集</span>
            </div>
            <div className="text-2xl font-bold text-ind-white">{systemStats.collectedClues}</div>
          </div>
          <div className="bg-ind-dark border border-ind-border rounded-sm p-4">
            <div className="flex items-center gap-2 mb-2">
              <Lock className="w-5 h-5 text-ind-red" />
              <span className="text-sm text-ind-gray">权限升级</span>
            </div>
            <div className="text-2xl font-bold text-ind-white">{systemStats.permissionUpgrades}</div>
          </div>
        </div>

        {/* 标签页导航 */}
        <div className="flex gap-2 mb-6">
          {[
            { id: 'wiki', label: 'Wiki管理', icon: BookOpen },
            { id: 'content', label: '动态内容', icon: Settings },
            { id: 'clues', label: '线索管理', icon: Search },
            { id: 'permissions', label: '权限控制', icon: Lock },
            { id: 'monitoring', label: '系统监控', icon: Monitor }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-sm transition-colors ${
                activeTab === tab.id
                  ? 'bg-ind-orange text-ind-black'
                  : 'bg-ind-dark border border-ind-border text-ind-gray hover:text-ind-white'
              }`}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </div>

        {/* Wiki管理标签页 - 新版Wiki管理器 */}
        {activeTab === 'wiki' && (
          <div className="h-[calc(100vh-200px)]">
            <WikiManager />
          </div>
        )}

        {/* 内容管理标签页 */}
        {activeTab === 'content' && (
          <div className="bg-ind-dark border border-ind-border rounded-sm p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="font-display text-xl font-bold text-ind-orange">动态内容配置</h2>
              <button
                onClick={() => setShowCreateForm(true)}
                className="flex items-center gap-2 px-4 py-2 bg-ind-orange text-ind-black rounded-sm hover:bg-ind-orange/80 transition-colors"
              >
                <Plus className="w-4 h-4" />
                添加配置
              </button>
            </div>

            {/* 创建表单 */}
            <AnimatePresence>
              {showCreateForm && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mb-6 p-4 bg-ind-mid border border-ind-border rounded-sm"
                >
                  <h3 className="font-bold text-ind-white mb-4">创建新的动态内容</h3>
                  
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm text-ind-gray mb-1">页面ID</label>
                      <input
                        type="text"
                        value={formData.page_id}
                        onChange={(e) => setFormData({...formData, page_id: e.target.value})}
                        className="w-full p-2 bg-ind-dark border border-ind-border rounded-sm text-ind-white"
                        placeholder="space-history"
                      />
                    </div>

                    <div>
                      <label className="block text-sm text-ind-gray mb-1">元素ID</label>
                      <input
                        type="text"
                        value={formData.element_id}
                        onChange={(e) => setFormData({...formData, element_id: e.target.value})}
                        className="w-full p-2 bg-ind-dark border border-ind-border rounded-sm text-ind-white"
                        placeholder="dynamic-element-1"
                      />
                    </div>

                    <div>
                      <label className="block text-sm text-ind-gray mb-1">控制类型</label>
                      <select
                        value={formData.control_type}
                        onChange={(e) => setFormData({...formData, control_type: e.target.value})}
                        className="w-full p-2 bg-ind-dark border border-ind-border rounded-sm text-ind-white"
                      >
                        <option value="hover_text">悬停文本</option>
                        <option value="color_change">颜色变化</option>
                        <option value="hyperlink">超链接</option>
                        <option value="hover_clue">线索悬停</option>
                        <option value="terminal_input">终端输入</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm text-ind-gray mb-1">变化颜色</label>
                      <input
                        type="color"
                        value={formData.color_change}
                        onChange={(e) => setFormData({...formData, color_change: e.target.value})}
                        className="w-full h-10 bg-ind-dark border border-ind-border rounded-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-sm text-ind-gray mb-1">原始内容</label>
                      <input
                        type="text"
                        value={formData.original_content}
                        onChange={(e) => setFormData({...formData, original_content: e.target.value})}
                        className="w-full p-2 bg-ind-dark border border-ind-border rounded-sm text-ind-white"
                        placeholder="显示的文本"
                      />
                    </div>

                    <div>
                      <label className="block text-sm text-ind-gray mb-1">悬停内容</label>
                      <input
                        type="text"
                        value={formData.hover_content}
                        onChange={(e) => setFormData({...formData, hover_content: e.target.value})}
                        className="w-full p-2 bg-ind-dark border border-ind-border rounded-sm text-ind-white"
                        placeholder="悬停时显示的文本"
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label className="block text-sm text-ind-gray mb-1">链接URL</label>
                      <input
                        type="text"
                        value={formData.hyperlink_url}
                        onChange={(e) => setFormData({...formData, hyperlink_url: e.target.value})}
                        className="w-full p-2 bg-ind-dark border border-ind-border rounded-sm text-ind-white"
                        placeholder="/wiki/technology"
                      />
                    </div>
                  </div>

                  <div className="flex gap-2 mt-4">
                    <button
                      onClick={handleCreateContent}
                      className="flex items-center gap-2 px-4 py-2 bg-ind-green text-ind-black rounded-sm hover:bg-ind-green/80 transition-colors"
                    >
                      <Save className="w-4 h-4" />
                      保存
                    </button>
                    <button
                      onClick={() => {
                        setShowCreateForm(false)
                        resetForm()
                      }}
                      className="flex items-center gap-2 px-4 py-2 bg-ind-red text-ind-white rounded-sm hover:bg-ind-red/80 transition-colors"
                    >
                      <X className="w-4 h-4" />
                      取消
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* 配置列表 */}
            <div className="space-y-3">
              {contentConfigs.map((config) => (
                <motion.div
                  key={config.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`p-4 border rounded-sm transition-all ${
                    config.is_active 
                      ? 'bg-ind-dark border-ind-border' 
                      : 'bg-ind-mid border-ind-muted opacity-50'
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="font-mono text-sm text-ind-orange">
                          {getControlTypeLabel(config.control_type)}
                        </span>
                        <span className="text-sm text-ind-gray">
                          页面: {config.page_id} | 元素: {config.element_id}
                        </span>
                        {!config.is_active && (
                          <span className="text-xs bg-ind-red text-ind-white px-2 py-1 rounded">
                            已禁用
                          </span>
                        )}
                      </div>
                      
                      <div className="text-sm text-ind-gray">
                        <div>原始: {config.original_content}</div>
                        <div>悬停: {config.hover_content}</div>
                        {config.hyperlink_url && (
                          <div>链接: {config.hyperlink_url}</div>
                        )}
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <button
                        onClick={() => handleToggleContent(config.id, config.is_active)}
                        className={`p-2 rounded-sm transition-colors ${
                          config.is_active
                            ? 'bg-ind-orange text-ind-black hover:bg-ind-orange/80'
                            : 'bg-ind-gray text-ind-white hover:bg-ind-gray/80'
                        }`}
                      >
                        {config.is_active ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}

              {contentConfigs.length === 0 && (
                <div className="text-center py-8 text-ind-muted">
                  <Settings className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p>暂无动态内容配置</p>
                  <p className="text-xs mt-1">点击"添加配置"创建新的配置</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* 线索管理标签页 */}
        {activeTab === 'clues' && (
          <div className="bg-ind-dark border border-ind-border rounded-sm p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="font-display text-xl font-bold text-ind-orange">线索管理</h2>
              <button
                onClick={() => setShowClueForm(true)}
                className="flex items-center gap-2 px-4 py-2 bg-ind-orange text-ind-black rounded-sm hover:bg-ind-orange/80 transition-colors"
              >
                <Plus className="w-4 h-4" />
                添加线索
              </button>
            </div>

            {/* 线索创建/编辑表单 */}
            <AnimatePresence>
              {showClueForm && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mb-6 p-4 bg-ind-mid border border-ind-border rounded-sm"
                >
                  <h3 className="font-bold text-ind-white mb-4">
                    {editingClue ? '编辑线索' : '创建新线索'}
                  </h3>
                  
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm text-ind-gray mb-1">线索索引</label>
                      <input
                        type="text"
                        value={clueFormData.clue_index}
                        onChange={(e) => setClueFormData({...clueFormData, clue_index: e.target.value})}
                        className="w-full p-2 bg-ind-dark border border-ind-border rounded-sm text-ind-white"
                        placeholder="CLUE_011"
                        disabled={!!editingClue} // 编辑时不可修改索引
                      />
                    </div>

                    <div>
                      <label className="block text-sm text-ind-gray mb-1">线索名称</label>
                      <input
                        type="text"
                        value={clueFormData.clue_name}
                        onChange={(e) => setClueFormData({...clueFormData, clue_name: e.target.value})}
                        className="w-full p-2 bg-ind-dark border border-ind-border rounded-sm text-ind-white"
                        placeholder="新线索名称"
                      />
                    </div>

                    <div>
                      <label className="block text-sm text-ind-gray mb-1">线索类型</label>
                      <select
                        value={clueFormData.content_type}
                        onChange={(e) => setClueFormData({...clueFormData, content_type: e.target.value})}
                        className="w-full p-2 bg-ind-dark border border-ind-border rounded-sm text-ind-white"
                      >
                        <option value="year">年份</option>
                        <option value="code">代码</option>
                        <option value="name">名称</option>
                        <option value="location">位置</option>
                        <option value="document">文档</option>
                        <option value="experiment">实验</option>
                        <option value="secret">机密</option>
                        <option value="protocol">协议</option>
                        <option value="password">密码</option>
                        <option value="admin_code">管理员代码</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm text-ind-gray mb-1">页面路径</label>
                      <input
                        type="text"
                        value={clueFormData.page_url}
                        onChange={(e) => setClueFormData({...clueFormData, page_url: e.target.value})}
                        className="w-full p-2 bg-ind-dark border border-ind-border rounded-sm text-ind-white"
                        placeholder="/wiki/space-history"
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label className="block text-sm text-ind-gray mb-1">线索描述</label>
                      <textarea
                        value={clueFormData.clue_description}
                        onChange={(e) => setClueFormData({...clueFormData, clue_description: e.target.value})}
                        className="w-full p-2 bg-ind-dark border border-ind-border rounded-sm text-ind-white"
                        rows={3}
                        placeholder="线索的详细描述..."
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label className="block text-sm text-ind-gray mb-1">线索内容（用户在终端输入的内容）</label>
                      <input
                        type="text"
                        value={clueFormData.content_value}
                        onChange={(e) => setClueFormData({...clueFormData, content_value: e.target.value})}
                        className="w-full p-2 bg-ind-dark border border-ind-border rounded-sm text-ind-white"
                        placeholder="用户需要在终端输入的内容"
                      />
                    </div>
                  </div>

                  <div className="flex gap-2 mt-4">
                    <button
                      onClick={editingClue ? handleUpdateClue : handleCreateClue}
                      className="flex items-center gap-2 px-4 py-2 bg-ind-green text-ind-black rounded-sm hover:bg-ind-green/80 transition-colors"
                    >
                      <Save className="w-4 h-4" />
                      {editingClue ? '更新' : '创建'}
                    </button>
                    <button
                      onClick={() => {
                        setShowClueForm(false)
                        resetClueForm()
                      }}
                      className="flex items-center gap-2 px-4 py-2 bg-ind-red text-ind-white rounded-sm hover:bg-ind-red/80 transition-colors"
                    >
                      <X className="w-4 h-4" />
                      取消
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
            
            <div className="space-y-3">
              {clueConfigs.map((clue) => (
                <motion.div
                  key={clue.clue_index}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="p-4 bg-ind-dark border border-ind-border rounded-sm"
                >
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <span className="text-lg">{getClueTypeIcon(clue.content_type)}</span>
                        <span className="font-mono text-sm text-ind-orange">{clue.clue_index}</span>
                        <span className="text-ind-white font-bold">{clue.clue_name}</span>
                      </div>
                      
                      <div className="text-sm text-ind-gray">
                        <div>描述: {clue.clue_description}</div>
                        <div>内容: {clue.content_value}</div>
                        <div>页面: {clue.page_url}</div>
                        <div>类型: {clue.content_type}</div>
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <button
                        onClick={() => handleEditClue(clue)}
                        className="p-2 bg-ind-blue text-ind-white rounded-sm hover:bg-ind-blue/80 transition-colors"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteClue(clue.clue_index)}
                        className="p-2 bg-ind-red text-ind-white rounded-sm hover:bg-ind-red/80 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>

            {clueConfigs.length === 0 && (
              <div className="text-center py-8 text-ind-muted">
                <Search className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>暂无线索配置</p>
                <p className="text-xs mt-1">点击"添加线索"创建新的线索</p>
              </div>
            )}
          </div>
        )}

        {/* 权限控制标签页 */}
        {activeTab === 'permissions' && (
          <div className="bg-ind-dark border border-ind-border rounded-sm p-6">
            <h2 className="font-display text-xl font-bold text-ind-orange mb-6">权限升级规则</h2>
            
            <div className="space-y-4">
              {permissionConfigs.map((config) => (
                <motion.div
                  key={config.target_level}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="p-4 bg-ind-dark border border-ind-border rounded-sm"
                >
                  <div className="flex items-center gap-2 mb-3">
                    <Lock className="w-5 h-5 text-ind-orange" />
                    <span className="font-bold text-ind-white">等级 {config.target_level}</span>
                    <span className="text-sm text-ind-gray">需要 {config.required_clue_count} 个线索</span>
                  </div>
                  
                  <div className="text-sm text-ind-gray space-y-2">
                    <div>命令: <span className="text-ind-orange font-mono">{config.command}</span></div>
                    <div>成功消息: {config.success_message}</div>
                    <div>要求: {config.requirements.join(', ')}</div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        )}

        {/* 系统监控标签页 */}
        {activeTab === 'monitoring' && (
          <div className="bg-ind-dark border border-ind-border rounded-sm p-6">
            <h2 className="font-display text-xl font-bold text-ind-orange mb-6">系统使用情况监控</h2>
            
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <h3 className="font-bold text-ind-white mb-4">用户行为统计</h3>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-ind-gray">总用户数:</span>
                    <span className="text-ind-white font-mono">{systemStats.totalUsers}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-ind-gray">活跃会话:</span>
                    <span className="text-ind-white font-mono">{systemStats.activeSessions}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-ind-gray">权限升级次数:</span>
                    <span className="text-ind-white font-mono">{systemStats.permissionUpgrades}</span>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="font-bold text-ind-white mb-4">线索收集统计</h3>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-ind-gray">总线索数:</span>
                    <span className="text-ind-white font-mono">{systemStats.totalClues}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-ind-gray">已收集:</span>
                    <span className="text-ind-white font-mono">{systemStats.collectedClues}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-ind-gray">收集率:</span>
                    <span className="text-ind-white font-mono">
                      {systemStats.totalClues > 0 
                        ? Math.round((systemStats.collectedClues / systemStats.totalClues) * 100)
                        : 0}%
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6 p-4 bg-ind-mid border border-ind-border rounded-sm">
              <h3 className="font-bold text-ind-white mb-2">系统状态</h3>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-ind-green rounded-full"></div>
                <span className="text-ind-gray">所有服务运行正常</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
