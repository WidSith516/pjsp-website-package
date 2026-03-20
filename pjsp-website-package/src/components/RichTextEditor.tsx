import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Bold, Italic, Underline, List, ListOrdered, Quote, Code, 
  Link, Image, Table, Eye, Save, X, Plus, Zap, Lock, 
  Sparkles, Search, Key, Terminal, Shield, Highlighter, 
  Grid, FileText, Layers, ChevronDown, ChevronRight
} from 'lucide-react'
import { usePermission } from '../hooks/usePermission'
import { supabase } from '../lib/supabase'

interface RichTextEditorProps {
  initialContent?: any
  pageId: string
  onSave?: (content: any) => void
  readOnly?: boolean
}

interface ArgElement {
  id: string
  type: 'clue' | 'hidden_content' | 'unlock_condition'
  trigger: {
    permissionLevel?: number
    cluesRequired?: string[]
    secretCode?: string
  }
  content: string
  position: { x: number; y: number }
}

export default function RichTextEditor({ initialContent, pageId, onSave, readOnly = false }: RichTextEditorProps) {
  const { userLevel, collectedClues } = usePermission()
  const [content, setContent] = useState(initialContent || {
    type: 'doc',
    content: []
  })
  const [showArgPanel, setShowArgPanel] = useState(false)
  const [selectedElement, setSelectedElement] = useState<ArgElement | null>(null)
  const [activeTab, setActiveTab] = useState('edit')
  const [showBlockPanel, setShowBlockPanel] = useState(false)
  const [showImageDialog, setShowImageDialog] = useState(false)
  const [showTableDialog, setShowTableDialog] = useState(false)
  const editorRef = useRef<HTMLDivElement>(null)

  // 点击外部关闭面板
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement
      if (!target.closest('.rich-text-editor')) {
        setShowArgPanel(false)
        setShowBlockPanel(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // 处理文本格式化
  const formatText = (command: string, value?: string) => {
    document.execCommand(command, false, value || '')
    if (editorRef.current) {
      setContent(getContentFromEditor())
    }
  }

  // 从编辑器获取内容
  const getContentFromEditor = () => {
    if (!editorRef.current) return { type: 'doc', content: [] }
    
    return {
      type: 'doc',
      content: editorRef.current.innerHTML,
      metadata: {
        lastModified: new Date().toISOString(),
        editor: 'rich-text',
        version: '1.0'
      }
    }
  }

  // 保存内容
  const handleSave = async () => {
    try {
      const newContent = getContentFromEditor()
      
      // 保存到数据库
      const { error } = await supabase
        .from('wiki_content_versions')
        .insert({
          page_id: pageId,
          version_number: Date.now(), // 简单的版本号
          content: newContent,
          content_type: 'rich_text',
          updated_by: 'admin',
          is_current: true
        })

      if (error) throw error

      // 标记页面为"新内容"
      await markAsNew(pageId)
      
      onSave?.(newContent)
      alert('内容保存成功！')
    } catch (error) {
      console.error('保存失败:', error)
      alert('保存失败，请重试')
    }
  }

  // 插入表格
  const insertTable = (rows: number, cols: number) => {
    if (!editorRef.current) return
    
    let tableHTML = '<table class="w-full border-collapse border border-ind-border my-4">'
    
    for (let i = 0; i < rows; i++) {
      tableHTML += '<tr>'
      for (let j = 0; j < cols; j++) {
        const cellContent = i === 0 ? `<strong>标题 ${j + 1}</strong>` : `单元格 ${i},${j + 1}`
        tableHTML += `<td class="border border-ind-border p-2">${cellContent}</td>`
      }
      tableHTML += '</tr>'
    }
    
    tableHTML += '</table>'
    
    document.execCommand('insertHTML', false, tableHTML)
    setContent(getContentFromEditor())
  }

  // 显示表格对话框
  const showTableCreationDialog = () => {
    const rows = parseInt(prompt('请输入行数:', '3') || '3')
    const cols = parseInt(prompt('请输入列数:', '3') || '3')
    
    if (rows > 0 && cols > 0) {
      insertTable(rows, cols)
    }
  }

  // 显示图片对话框
  const showImageDialogHandler = () => {
    const url = prompt('请输入图片URL:')
    const alt = prompt('请输入图片描述:', '')
    
    if (url) {
      insertImage(url, alt || '')
    }
  }

  // 插入图片
  const insertImage = (url: string, alt: string = '') => {
    const imageHTML = `<img src="${url}" alt="${alt}" class="max-w-full h-auto my-4 rounded-sm border border-ind-border" />`
    document.execCommand('insertHTML', false, imageHTML)
    setContent(getContentFromEditor())
  }

  // 插入高亮文本
  const insertHighlight = (text: string, color: string = '#fbbf24') => {
    const highlightHTML = `<span style="background-color: ${color}20; border: 1px solid ${color}; padding: 2px 4px; border-radius: 2px;">${text}</span>`
    document.execCommand('insertHTML', false, highlightHTML)
    setContent(getContentFromEditor())
  }

  // 插入工业面板
  const insertIndustrialPanel = () => {
    const panelHTML = `
      <div class="industrial-panel p-6 rounded-sm border-2 border-ind-orange bg-ind-dark my-4">
        <div class="flex items-center gap-2 mb-3">
          <div class="w-3 h-3 bg-ind-orange rounded-full animate-pulse"></div>
          <h3 class="font-bold text-ind-orange">工业控制面板</h3>
        </div>
        <div class="space-y-2 text-sm text-ind-gray">
          <p>系统状态: <span class="text-ind-green">正常运行</span></p>
          <p>安全等级: <span class="text-ind-orange">CLASSIFIED</span></p>
          <p>访问权限: <span class="text-ind-blue">工程师级别</span></p>
        </div>
      </div>
    `
    document.execCommand('insertHTML', false, panelHTML)
    setContent(getContentFromEditor())
  }

  // 插入权限徽章
  const insertPermissionBadge = (level: number, label: string) => {
    const badgeColors = {
      1: 'bg-green-500',
      2: 'bg-blue-500', 
      3: 'bg-orange-500',
      4: 'bg-red-500',
      5: 'bg-purple-500'
    }
    
    const badgeHTML = `
      <span class="inline-flex items-center gap-1 px-2 py-1 text-xs font-bold rounded-sm text-white ${badgeColors[level as keyof typeof badgeColors]}">
        <Shield className="w-3 h-3" />
        ${label}
      </span>
    `
    document.execCommand('insertHTML', false, badgeHTML)
    setContent(getContentFromEditor())
  }

  // 插入代码块
  const insertCodeBlock = () => {
    const codeHTML = `
      <pre class="bg-ind-mid border border-ind-border rounded-sm p-4 my-4 overflow-x-auto">
        <code class="text-ind-green font-mono text-sm">
          // 代码示例<br/>
          function initializeSystem() {<br/>
          &nbsp;&nbsp;console.log('系统初始化中...');<br/>
          &nbsp;&nbsp;return 'SUCCESS';<br/>
          }
        </code>
      </pre>
    `
    document.execCommand('insertHTML', false, codeHTML)
    setContent(getContentFromEditor())
  }

  // 标记为新内容
  const markAsNew = async (pageId: string) => {
    try {
      await supabase
        .from('page_tag_associations')
        .upsert({
          page_id: pageId,
          tag_id: 'new',
          applied_by: 'admin'
        })
    } catch (error) {
      console.error('标记新内容失败:', error)
    }
  }

  // 插入ARG元素
  const insertArgElement = (elementType: ArgElement['type']) => {
    const element: ArgElement = {
      id: `arg_${Date.now()}`,
      type: elementType,
      trigger: {
        permissionLevel: elementType === 'hidden_content' ? userLevel + 1 : undefined,
        cluesRequired: elementType === 'clue' ? [] : undefined
      },
      content: '',
      position: { x: 0, y: 0 }
    }

    const argHtml = `
      <div class="arg-element" data-arg-id="${element.id}" data-arg-type="${element.type}" 
           contenteditable="false" style="
             background: ${getArgElementStyle(element.type).background};
             border: ${getArgElementStyle(element.type).border};
             padding: 8px;
             border-radius: 4px;
             margin: 8px 0;
             cursor: pointer;
           ">
        <div class="flex items-center gap-2">
          ${getArgElementIcon(element.type)}
          <span class="text-sm font-medium">${getArgElementTitle(element.type)}</span>
          <span class="text-xs opacity-70">[点击编辑]</span>
        </div>
      </div>
    `

    if (editorRef.current) {
      editorRef.current.insertAdjacentHTML('beforeend', argHtml)
      setShowArgPanel(false)
    }
  }

  // 获取ARG元素样式
  const getArgElementStyle = (type: ArgElement['type']) => {
    const styles = {
      clue: {
        background: 'rgba(139, 92, 246, 0.1)',
        border: '1px solid #8b5cf6'
      },
      hidden_content: {
        background: 'rgba(245, 158, 11, 0.1)', 
        border: '1px solid #f59e0b'
      },
      unlock_condition: {
        background: 'rgba(6, 182, 212, 0.1)',
        border: '1px solid #06b6d4'
      }
    }
    return styles[type]
  }

  // 获取ARG元素图标
  const getArgElementIcon = (type: ArgElement['type']) => {
    const icons = {
      clue: '<svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M9.5 3A6.5 6.5 0 0 1 16 9.5c0 1.61-.59 3.09-1.56 4.23l.27.27h.79l5 5-1.5 1.5-5-5v-.79l-.27-.27A6.516 6.516 0 0 1 9.5 16 6.5 6.5 0 0 1 3 9.5 6.5 6.5 0 0 1 9.5 3m0 2C7 5 5 7 5 9.5S7 14 9.5 14 14 12 14 9.5 12 5 9.5 5z"/></svg>',
      hidden_content: '<svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 17h-2v-2h2v2zm2.07-7.75l-.9.92C13.45 12.9 13 13.5 13 15h-2v-.5c0-1.1.45-2.1 1.17-2.83l1.24-1.26c.37-.36.59-.86.59-1.41 0-1.1-.9-2-2-2s-2 .9-2 2H8c0-2.21 1.79-4 4-4s4 1.79 4 4c0 .88-.36 1.68-.93 2.25z"/></svg>',
      unlock_condition: '<svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z"/></svg>'
    }
    return icons[type]
  }

  // 获取ARG元素标题
  const getArgElementTitle = (type: ArgElement['type']) => {
    const titles = {
      clue: '可收集线索',
      hidden_content: '隐藏内容',
      unlock_condition: '解锁条件'
    }
    return titles[type]
  }

  return (
    <div className="rich-text-editor">
      {/* 编辑器头部工具栏 */}
      {!readOnly && (
        <div className="bg-ind-dark border border-ind-border rounded-sm p-3 mb-4">
          <div className="flex items-center gap-2 mb-3">
            {/* 基础格式化按钮 */}
            <button
              onClick={() => formatText('bold')}
              className="p-2 bg-ind-mid border border-ind-border rounded-sm hover:bg-ind-orange hover:text-ind-black transition-colors"
              title="粗体"
            >
              <Bold className="w-4 h-4" />
            </button>
            <button
              onClick={() => formatText('italic')}
              className="p-2 bg-ind-mid border border-ind-border rounded-sm hover:bg-ind-orange hover:text-ind-black transition-colors"
              title="斜体"
            >
              <Italic className="w-4 h-4" />
            </button>
            <button
              onClick={() => formatText('underline')}
              className="p-2 bg-ind-mid border border-ind-border rounded-sm hover:bg-ind-orange hover:text-ind-black transition-colors"
              title="下划线"
            >
              <Underline className="w-4 h-4" />
            </button>

            <div className="w-px h-6 bg-ind-border mx-2"></div>

            {/* 列表按钮 */}
            <button
              onClick={() => formatText('insertUnorderedList')}
              className="p-2 bg-ind-mid border border-ind-border rounded-sm hover:bg-ind-orange hover:text-ind-black transition-colors"
              title="无序列表"
            >
              <List className="w-4 h-4" />
            </button>
            <button
              onClick={() => formatText('insertOrderedList')}
              className="p-2 bg-ind-mid border border-ind-border rounded-sm hover:bg-ind-orange hover:text-ind-black transition-colors"
              title="有序列表"
            >
              <ListOrdered className="w-4 h-4" />
            </button>

            <div className="w-px h-6 bg-ind-border mx-2"></div>

            {/* 特殊格式按钮 */}
            <button
              onClick={() => formatText('formatBlock', 'blockquote')}
              className="p-2 bg-ind-mid border border-ind-border rounded-sm hover:bg-ind-orange hover:text-ind-black transition-colors"
              title="引用"
            >
              <Quote className="w-4 h-4" />
            </button>
            <button
              onClick={insertCodeBlock}
              className="p-2 bg-ind-mid border border-ind-border rounded-sm hover:bg-ind-orange hover:text-ind-black transition-colors"
              title="代码块"
            >
              <Code className="w-4 h-4" />
            </button>

            <div className="w-px h-6 bg-ind-border mx-2"></div>

            {/* 媒体和结构按钮 */}
            <button
              onClick={showImageDialogHandler}
              className="p-2 bg-ind-mid border border-ind-border rounded-sm hover:bg-ind-orange hover:text-ind-black transition-colors"
              title="插入图片"
            >
              <Image className="w-4 h-4" />
            </button>
            <button
              onClick={showTableCreationDialog}
              className="p-2 bg-ind-mid border border-ind-border rounded-sm hover:bg-ind-orange hover:text-ind-black transition-colors"
              title="插入表格"
            >
              <Table className="w-4 h-4" />
            </button>

            <div className="w-px h-6 bg-ind-border mx-2"></div>

            {/* 高亮和特殊效果 */}
            <button
              onClick={() => {
                const text = prompt('请输入要高亮的文本:')
                if (text) insertHighlight(text)
              }}
              className="p-2 bg-ind-mid border border-ind-border rounded-sm hover:bg-ind-orange hover:text-ind-black transition-colors"
              title="高亮文本"
            >
              <Highlighter className="w-4 h-4" />
            </button>
            
            {/* 块级元素下拉菜单 */}
            <div className="relative">
              <button
                onClick={() => setShowBlockPanel(!showBlockPanel)}
                className="flex items-center gap-1 p-2 bg-ind-mid border border-ind-border rounded-sm hover:bg-ind-orange hover:text-ind-black transition-colors"
                title="插入块级元素"
              >
                <Layers className="w-4 h-4" />
                <ChevronDown className="w-3 h-3" />
              </button>
              
              <AnimatePresence>
                {showBlockPanel && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="absolute top-full left-0 mt-1 bg-ind-dark border border-ind-border rounded-sm shadow-lg z-10 min-w-[200px]"
                  >
                    <button
                      onClick={() => {
                        insertIndustrialPanel()
                        setShowBlockPanel(false)
                      }}
                      className="w-full flex items-center gap-2 p-3 text-left hover:bg-ind-mid transition-colors"
                    >
                      <Grid className="w-4 h-4" />
                      <span className="text-sm">工业控制面板</span>
                    </button>
                    <button
                      onClick={() => {
                        insertPermissionBadge(3, 'CLASSIFIED')
                        setShowBlockPanel(false)
                      }}
                      className="w-full flex items-center gap-2 p-3 text-left hover:bg-ind-mid transition-colors"
                    >
                      <Shield className="w-4 h-4" />
                      <span className="text-sm">权限徽章</span>
                    </button>
                    <button
                      onClick={() => {
                        const level = parseInt(prompt('权限等级 (1-5):', '3') || '3')
                        const labels = {1: 'GUEST', 2: 'INTERN', 3: 'EXPLORER', 4: 'TECHNICIAN', 5: 'ENGINEER'}
                        insertPermissionBadge(level, labels[level as keyof typeof labels] || 'UNKNOWN')
                        setShowBlockPanel(false)
                      }}
                      className="w-full flex items-center gap-2 p-3 text-left hover:bg-ind-mid transition-colors"
                    >
                      <Lock className="w-4 h-4" />
                      <span className="text-sm">自定义权限徽章</span>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="w-px h-6 bg-ind-border mx-2"></div>

            {/* ARG元素按钮 */}
            <button
              onClick={() => setShowArgPanel(!showArgPanel)}
              className="flex items-center gap-2 px-3 py-2 bg-ind-blue text-ind-white rounded-sm hover:bg-ind-blue/80 transition-colors"
              title="插入ARG元素"
            >
              <Zap className="w-4 h-4" />
              <span className="text-sm">ARG元素</span>
            </button>

            <div className="flex-1"></div>

            {/* 预览和保存按钮 */}
            <button
              onClick={() => setActiveTab(activeTab === 'edit' ? 'preview' : 'edit')}
              className="flex items-center gap-2 px-3 py-2 bg-ind-green text-ind-black rounded-sm hover:bg-ind-green/80 transition-colors"
            >
              <Eye className="w-4 h-4" />
              <span className="text-sm">{activeTab === 'edit' ? '预览' : '编辑'}</span>
            </button>
            <button
              onClick={handleSave}
              className="flex items-center gap-2 px-3 py-2 bg-ind-orange text-ind-black rounded-sm hover:bg-ind-orange/80 transition-colors"
            >
              <Save className="w-4 h-4" />
              <span className="text-sm">保存</span>
            </button>
          </div>

          {/* ARG元素面板 */}
          <AnimatePresence>
            {showArgPanel && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="bg-ind-mid border border-ind-border rounded-sm p-3"
              >
                <h4 className="font-bold text-ind-white mb-3">插入ARG元素</h4>
                <div className="grid grid-cols-3 gap-3">
                  <button
                    onClick={() => insertArgElement('clue')}
                    className="flex items-center gap-2 p-3 bg-ind-purple border border-ind-purple rounded-sm hover:bg-ind-purple/80 transition-colors"
                  >
                    <Search className="w-4 h-4" />
                    <span className="text-sm">可收集线索</span>
                  </button>
                  <button
                    onClick={() => insertArgElement('hidden_content')}
                    className="flex items-center gap-2 p-3 bg-ind-orange border border-ind-orange rounded-sm hover:bg-ind-orange/80 transition-colors"
                  >
                    <Lock className="w-4 h-4" />
                    <span className="text-sm">隐藏内容</span>
                  </button>
                  <button
                    onClick={() => insertArgElement('unlock_condition')}
                    className="flex items-center gap-2 p-3 bg-ind-cyan border border-ind-cyan rounded-sm hover:bg-ind-cyan/80 transition-colors"
                  >
                    <Key className="w-4 h-4" />
                    <span className="text-sm">解锁条件</span>
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* 编辑器主体 */}
      <div className="bg-ind-dark border border-ind-border rounded-sm">
        {activeTab === 'edit' ? (
          <div
            ref={editorRef}
            contentEditable={!readOnly}
            className="p-6 min-h-[400px] outline-none prose prose-invert max-w-none"
            style={{
              lineHeight: '1.6',
              fontSize: '14px'
            }}
            dangerouslySetInnerHTML={{
              __html: content.content || '<p>开始编写内容...</p>'
            }}
            onInput={() => {
              if (editorRef.current) {
                setContent(getContentFromEditor())
              }
            }}
          />
        ) : (
          <div className="p-6 min-h-[400px] prose prose-invert max-w-none">
            <div dangerouslySetInnerHTML={{ __html: content.content }} />
          </div>
        )}
      </div>

      {/* 权限提示 */}
      {userLevel < 2 && (
        <div className="mt-4 p-3 bg-ind-orange/10 border border-ind-orange rounded-sm">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-ind-orange" />
            <span className="text-sm text-ind-orange">
              当前权限等级: {userLevel}，某些高级功能可能受限
            </span>
          </div>
        </div>
      )}
    </div>
  )
}
