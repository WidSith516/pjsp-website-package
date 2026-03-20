import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { usePermission } from '../hooks/usePermission'
import { supabase } from '../lib/supabase'
import { ExternalLink, Search, Eye } from 'lucide-react'

interface DynamicContentProps {
  pageId: string
  elementId: string
  children: React.ReactNode
}

interface DynamicContentConfig {
  id: number
  element_id: string
  content_type: 'hover_text' | 'color_change' | 'hyperlink' | 'hover_clue' | 'terminal_input'
  original_content: string
  hover_content: string
  color_change: string
  hyperlink_url: string
  position_config: {
    top: string
    left: string
  }
}

export default function DynamicContent({ pageId, elementId, children }: DynamicContentProps) {
  const { userLevel, sessionId } = usePermission()
  const [config, setConfig] = useState<DynamicContentConfig | null>(null)
  const [isHovered, setIsHovered] = useState(false)
  const [clueFound, setClueFound] = useState(false)

  useEffect(() => {
    loadDynamicContent()
  }, [pageId, elementId])

  const loadDynamicContent = async () => {
    try {
      const { data, error } = await supabase
        .from('dynamic_content')
        .select('*')
        .eq('page_id', pageId)
        .eq('element_id', elementId)
        .eq('is_active', true)
        .single()

      if (data && !error) {
        setConfig(data)
      }
    } catch (error) {
      console.error('Error loading dynamic content:', error)
    }
  }

  const handleClueDiscovery = async () => {
    if (!config || clueFound) return

    try {
      // 记录线索发现
      const { data, error } = await supabase
        .from('clue_tracking')
        .select('*')
        .eq('content_value', config.hover_content)
        .eq('page_url', `/wiki/${pageId}`)
        .single()

      if (data && !error) {
        // 为当前用户创建线索记录
        await supabase
          .from('clue_tracking')
          .insert({
            session_id: sessionId,
            clue_index: data.clue_index,
            clue_name: data.clue_name,
            clue_description: data.clue_description,
            content_type: data.content_type,
            content_value: data.content_value,
            page_url: data.page_url,
            is_unlocked: true,
            unlocked_at: new Date().toISOString(),
            position_data: config.position_config
          })

        setClueFound(true)
        
        // 显示线索发现通知
        const event = new CustomEvent('clueDiscovered', {
          detail: {
            clueName: data.clue_name,
            clueDescription: data.clue_description,
            contentValue: data.content_value
          }
        })
        window.dispatchEvent(event)
      }
    } catch (error) {
      console.error('Error discovering clue:', error)
    }
  }

  const handleClick = () => {
    if (config?.hyperlink_url) {
      window.location.href = config.hyperlink_url
    } else {
      handleClueDiscovery()
    }
  }

  if (!config) {
    return <>{children}</>
  }

  const getDisplayContent = () => {
    if (config.content_type === 'hover_text' || config.content_type === 'hover_clue') {
      return isHovered ? config.hover_content : config.original_content
    }
    if (config.content_type === 'color_change') {
      return config.hover_content
    }
    return children
  }

  const getStyle = () => {
    const baseStyle: React.CSSProperties = {
      cursor: 'pointer',
      position: 'relative',
      transition: 'all 0.3s ease'
    }

    if (config.content_type === 'color_change') {
      baseStyle.color = isHovered ? config.color_change : 'inherit'
    }

    if (config.content_type === 'hover_text' || config.content_type === 'hover_clue') {
      baseStyle.position = 'relative'
      baseStyle.borderBottom = isHovered ? `1px dotted ${config.color_change}` : '1px solid transparent'
    }

    return baseStyle
  }

  const showClueIndicator = config.content_type === 'hover_clue' && isHovered

  return (
    <motion.span
      style={getStyle()}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={handleClick}
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      className="inline-block"
    >
      {getDisplayContent()}
      
      {showClueIndicator && (
        <motion.div
          initial={{ opacity: 0, scale: 0 }}
          animate={{ opacity: 1, scale: 1 }}
          className="absolute -top-2 -right-2 w-4 h-4 bg-ind-orange rounded-full flex items-center justify-center"
        >
          <Eye className="w-2 h-2 text-ind-black" />
        </motion.div>
      )}

      {config.hyperlink_url && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: isHovered ? 1 : 0 }}
          className="absolute -top-1 -right-1"
        >
          <ExternalLink className="w-3 h-3 text-ind-blue" />
        </motion.div>
      )}

      {/* 线索发现提示 */}
      <AnimatePresence>
        {clueFound && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="absolute top-full left-0 mt-1 bg-ind-green/90 text-ind-black px-2 py-1 rounded text-xs font-mono z-50"
          >
            ✓ 线索已收集
          </motion.div>
        )}
      </AnimatePresence>
    </motion.span>
  )
}
