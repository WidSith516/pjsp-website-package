import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { supabase } from '../lib/supabase'
import { Settings, Plus, Edit, Trash2, Save, X, Eye, EyeOff } from 'lucide-react'

interface ContentControl {
  id: number
  control_type: string
  page_id: string
  element_id?: string
  control_config: {
    original_content?: string
    hover_content?: string
    color_change?: string
    hyperlink_url?: string
    position_config?: { top: string; left: string }
    clue_index?: string
    is_active?: boolean
  }
  is_enabled: boolean
  created_at: string
}

interface AdminContentControlProps {
  pageId?: string
}

export default function AdminContentControl({ pageId }: AdminContentControlProps) {
  const [controls, setControls] = useState<ContentControl[]>([])
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [editingControl, setEditingControl] = useState<ContentControl | null>(null)
  const [formData, setFormData] = useState({
    control_type: 'hover_text',
    element_id: '',
    original_content: '',
    hover_content: '',
    color_change: '#ff6600',
    hyperlink_url: '',
    top: '50%',
    left: '50%'
  })

  useEffect(() => {
    loadControls()
  }, [pageId])

  const loadControls = async () => {
    try {
      let query = supabase
        .from('admin_content_controls')
        .select('*')
        .order('created_at', { ascending: false })

      if (pageId) {
        query = query.eq('page_id', pageId)
      }

      const { data, error } = await query

      if (data && !error) {
        setControls(data)
      }
    } catch (error) {
      console.error('Error loading controls:', error)
    }
  }

  const handleCreate = async () => {
    try {
      const { error } = await supabase
        .from('admin_content_controls')
        .insert({
          control_type: formData.control_type,
          page_id: pageId || 'global',
          element_id: formData.element_id,
          control_config: {
            original_content: formData.original_content,
            hover_content: formData.hover_content,
            color_change: formData.color_change,
            hyperlink_url: formData.hyperlink_url,
            position_config: {
              top: formData.top,
              left: formData.left
            }
          },
          is_enabled: true
        })

      if (!error) {
        setShowCreateForm(false)
        resetForm()
        loadControls()
      }
    } catch (error) {
      console.error('Error creating control:', error)
    }
  }

  const handleUpdate = async (control: ContentControl, updates: Partial<ContentControl>) => {
    try {
      const { error } = await supabase
        .from('admin_content_controls')
        .update(updates)
        .eq('id', control.id)

      if (!error) {
        loadControls()
        setEditingControl(null)
      }
    } catch (error) {
      console.error('Error updating control:', error)
    }
  }

  const handleDelete = async (controlId: number) => {
    try {
      const { error } = await supabase
        .from('admin_content_controls')
        .delete()
        .eq('id', controlId)

      if (!error) {
        loadControls()
      }
    } catch (error) {
      console.error('Error deleting control:', error)
    }
  }

  const resetForm = () => {
    setFormData({
      control_type: 'hover_text',
      element_id: '',
      original_content: '',
      hover_content: '',
      color_change: '#ff6600',
      hyperlink_url: '',
      top: '50%',
      left: '50%'
    })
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

  if (!pageId) {
    return (
      <div className="admin-content-control p-4 bg-ind-dark border border-ind-border rounded-sm">
        <h3 className="font-display text-lg font-bold text-ind-orange mb-4 flex items-center gap-2">
          <Settings className="w-5 h-5" />
          后台内容控制
        </h3>
        <p className="text-ind-gray text-sm">请选择具体页面进行内容控制管理</p>
      </div>
    )
  }

  return (
    <div className="admin-content-control">
      <div className="bg-ind-dark border border-ind-border rounded-sm p-4">
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-display text-lg font-bold text-ind-orange flex items-center gap-2">
            <Settings className="w-5 h-5" />
            后台内容控制 - {pageId}
          </h3>
          <button
            onClick={() => setShowCreateForm(true)}
            className="flex items-center gap-2 px-3 py-2 bg-ind-orange text-ind-black rounded-sm hover:bg-ind-orange/80 transition-colors"
          >
            <Plus className="w-4 h-4" />
            添加控制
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
              <h4 className="font-bold text-ind-white mb-3">创建新的内容控制</h4>
              
              <div className="grid md:grid-cols-2 gap-4">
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
                  onClick={handleCreate}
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

        {/* 控制列表 */}
        <div className="space-y-3">
          {controls.map((control) => (
            <motion.div
              key={control.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className={`p-4 border rounded-sm transition-all ${
                control.is_enabled 
                  ? 'bg-ind-dark border-ind-border' 
                  : 'bg-ind-mid border-ind-muted opacity-50'
              }`}
            >
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="font-mono text-sm text-ind-orange">
                      {getControlTypeLabel(control.control_type)}
                    </span>
                    <span className="text-sm text-ind-gray">
                      ID: {control.element_id}
                    </span>
                    {!control.is_enabled && (
                      <span className="text-xs bg-ind-red text-ind-white px-2 py-1 rounded">
                        已禁用
                      </span>
                    )}
                  </div>
                  
                  <div className="text-sm text-ind-gray">
                    <div>原始: {control.control_config.original_content}</div>
                    <div>悬停: {control.control_config.hover_content}</div>
                    {control.control_config.hyperlink_url && (
                      <div>链接: {control.control_config.hyperlink_url}</div>
                    )}
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => handleUpdate(control, { is_enabled: !control.is_enabled })}
                    className={`p-2 rounded-sm transition-colors ${
                      control.is_enabled
                        ? 'bg-ind-orange text-ind-black hover:bg-ind-orange/80'
                        : 'bg-ind-gray text-ind-white hover:bg-ind-gray/80'
                    }`}
                  >
                    {control.is_enabled ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                  
                  <button
                    onClick={() => handleDelete(control.id)}
                    className="p-2 bg-ind-red text-ind-white rounded-sm hover:bg-ind-red/80 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </motion.div>
          ))}

          {controls.length === 0 && (
            <div className="text-center py-8 text-ind-muted">
              <Settings className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>暂无内容控制配置</p>
              <p className="text-xs mt-1">点击"添加控制"创建新的配置</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
