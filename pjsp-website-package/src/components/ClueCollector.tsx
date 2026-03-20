import { useState, useEffect, useRef, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, Lock, Unlock, Eye } from 'lucide-react'
import { usePermission } from '../hooks/usePermission'
import { supabase } from '../lib/supabase'
import { isMockEnabled } from '../lib/env'

interface Clue {
  id: string
  type: 'text' | 'image' | 'document' | 'code' | 'frequency'
  content: string
  position: { x: number; y: number }
  requiredLevel: number
  isCollected: boolean
  description: string
  descriptionEn: string
}

interface ClueCollectorProps {
  pageId: string
  pageUrl: string
  children: React.ReactNode
}

export default function ClueCollector({ pageId, pageUrl, children }: ClueCollectorProps) {
  const { userLevel, collectedClues, addClue, sessionId } = usePermission()
  const [pageClues, setPageClues] = useState<Clue[]>([])
  const [showClueNotification, setShowClueNotification] = useState(false)
  const [lastCollectedClue, setLastCollectedClue] = useState<Clue | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  const loadPageClues = useCallback(async () => {
    try {
      if (isMockEnabled) {
        const defaults = getDefaultClues(pageUrl)
        setPageClues(defaults.map(c => ({ ...c, isCollected: collectedClues.includes(c.id) })))
        return
      }
      const { data, error } = await supabase
        .from('page_clues')
        .select('*')
        .eq('page_id', pageId)
        .eq('is_collectible', true)

      if (error) throw error

      if (data) {
        const cluesWithCollectedStatus = data.map((clue: { id: string }) => ({
          ...clue,
          isCollected: collectedClues.includes(clue.id)
        }))
        setPageClues(cluesWithCollectedStatus)
      }
    } catch (error) {
      console.error('加载页面线索失败:', error)
      setPageClues(getDefaultClues(pageUrl).map(c => ({ ...c, isCollected: collectedClues.includes(c.id) })))
    }
  }, [pageId, pageUrl, collectedClues])

  useEffect(() => {
    loadPageClues()
  }, [loadPageClues])

  const getDefaultClues = (url: string): Clue[] => {
    // 根据页面URL返回默认线索
    const defaultClues: Record<string, Clue[]> = {
      '/': [
        {
          id: 'home_logo_clue',
          type: 'text',
          content: 'CSA',
          position: { x: 45, y: 25 },
          requiredLevel: 1,
          isCollected: false,
          description: '在标题区域发现的联合航天局缩写',
          descriptionEn: 'Combined Space Agency abbreviation found in title area'
        },
        {
          id: 'home_cycle_clue',
          type: 'code',
          content: '72:00:00',
          position: { x: 85, y: 15 },
          requiredLevel: 2,
          isCollected: false,
          description: '倒计时显示的精确时间值',
          descriptionEn: 'Precise time value displayed in countdown'
        }
      ],
      '/pjsp/wiki/systems/loop': [
        {
          id: 'loop_frequency_clue',
          type: 'frequency',
          content: '432.7 Hz',
          position: { x: 60, y: 40 },
          requiredLevel: 2,
          isCollected: false,
          description: '时间循环的共振频率',
          descriptionEn: 'Resonance frequency of time loop'
        },
        {
          id: 'loop_iteration_clue',
          type: 'text',
          content: 'UNKNOWN',
          position: { x: 70, y: 65 },
          requiredLevel: 3,
          isCollected: false,
          description: '当前循环迭代次数的神秘标记',
          descriptionEn: 'Mysterious marker of current loop iteration'
        }
      ],
      '/pjsp/wiki/factions/csa': [
        {
          id: 'csa_foundation_clue',
          type: 'text',
          content: '1972',
          position: { x: 30, y: 50 },
          requiredLevel: 1,
          isCollected: false,
          description: '联合航天局成立年份',
          descriptionEn: 'Year of CSA foundation'
        },
        {
          id: 'csa_headquarters_clue',
          type: 'text',
          content: '日内瓦',
          position: { x: 55, y: 60 },
          requiredLevel: 2,
          isCollected: false,
          description: '总部位置信息',
          descriptionEn: 'Headquarters location information'
        }
      ]
    }

    return defaultClues[url] || []
  }

  const handleClueClick = async (clue: Clue) => {
    if (clue.isCollected) return
    
    // 检查权限
    if (userLevel < clue.requiredLevel) {
      return
    }

    try {
      // 收集线索
      await addClue(clue.id)
      
      // 更新本地状态
      setPageClues(prev => prev.map(c => 
        c.id === clue.id ? { ...c, isCollected: true } : c
      ))

      // 显示收集通知
      setLastCollectedClue(clue)
      setShowClueNotification(true)
      
      setTimeout(() => {
        setShowClueNotification(false)
        setLastCollectedClue(null)
      }, 3000)

      if (!isMockEnabled) {
        await supabase.from('clue_collection_logs').insert({
          session_id: sessionId,
          clue_id: clue.id,
          page_url: pageUrl,
          collection_method: 'manual_click'
        })
      } else {
        console.log('Mock clue_collection_logs.insert', {
          session_id: sessionId,
          clue_id: clue.id,
          page_url: pageUrl,
          collection_method: 'manual_click'
        })
      }
    } catch (error) {
      console.error('收集线索失败:', error)
    }
  }

  const getClueIcon = (type: string) => {
    switch (type) {
      case 'text': return <Eye className="w-3 h-3" />
      case 'code': return <span className="text-xs font-mono">#</span>
      case 'frequency': return <span className="text-xs">Hz</span>
      case 'image': return <span className="text-xs">🖼</span>
      case 'document': return <span className="text-xs">📄</span>
      default: return <Search className="w-3 h-3" />
    }
  }

  const getClueColor = (clue: Clue) => {
    if (clue.isCollected) return 'bg-ind-green border-ind-green'
    if (userLevel < clue.requiredLevel) return 'bg-ind-border border-ind-border'
    return 'bg-ind-orange border-ind-orange'
  }

  return (
    <div ref={containerRef} className="relative">
      {/* 主要内容 */}
      {children}
      
      {/* 页面线索指示器 */}
      <div className="clue-indicators">
        {pageClues.map((clue) => (
          <motion.div
            key={clue.id}
            className="absolute z-30 pointer-events-none"
            style={{
              left: `${clue.position.x}%`,
              top: `${clue.position.y}%`,
              transform: 'translate(-50%, -50%)'
            }}
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.5 }}
          >
            <div 
              className={`w-6 h-6 rounded-full border-2 flex items-center justify-center cursor-pointer pointer-events-auto transition-all duration-300 ${getClueColor(clue)}`}
              onClick={() => handleClueClick(clue)}
              title={clue.description}
            >
              {clue.isCollected ? (
                <Unlock className="w-3 h-3 text-ind-white" />
              ) : userLevel < clue.requiredLevel ? (
                <Lock className="w-3 h-3 text-ind-muted" />
              ) : (
                getClueIcon(clue.type)
              )}
            </div>
            
            {/* 悬停显示线索信息 */}
            <motion.div
              className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 opacity-0 pointer-events-none"
              whileHover={{ opacity: 1 }}
            >
              <div className="bg-ind-dark border border-ind-border rounded-sm p-2 text-xs max-w-48">
                <div className="font-bold text-ind-orange mb-1">
                  {userLevel < clue.requiredLevel ? '需要更高权限' : '发现线索'}
                </div>
                <div className="text-ind-gray">{clue.description}</div>
                <div className="text-ind-muted text-[10px] mt-1">
                  所需权限: 级别 {clue.requiredLevel}
                </div>
              </div>
            </motion.div>
          </motion.div>
        ))}
      </div>

      {/* 线索收集通知 */}
      <AnimatePresence>
        {showClueNotification && lastCollectedClue && (
          <motion.div
            initial={{ opacity: 0, y: -50, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -50, scale: 0.8 }}
            className="fixed top-4 right-4 z-50 bg-ind-dark border border-ind-green rounded-sm p-4 max-w-sm"
          >
            <div className="flex items-center gap-2 mb-2">
              <Unlock className="w-5 h-5 text-ind-green" />
              <span className="font-bold text-ind-green">线索已收集</span>
            </div>
            <div className="text-sm text-ind-gray">
              {lastCollectedClue.description}
            </div>
            <div className="text-xs text-ind-muted mt-2">
              当前已收集: {collectedClues.length} 个线索
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

// 页面线索管理组件
export function PageClueManager() {
  const { userLevel, collectedClues } = usePermission()
  const [allClues, setAllClues] = useState<any[]>([])
  const [showClueList, setShowClueList] = useState(false)

  useEffect(() => {
    loadAllClues()
  }, [])

  const loadAllClues = async () => {
    try {
      const { data } = await supabase
        .from('page_clues')
        .select('*')
        .order('page_url')
      
      if (data) {
        setAllClues(data)
      }
    } catch (error) {
      console.error('加载所有线索失败:', error)
    }
  }

  const availableClues = allClues.filter(clue => 
    !collectedClues.includes(clue.id) && userLevel >= clue.required_level
  )

  return (
    <div className="page-clue-manager">
      <button
        onClick={() => setShowClueList(!showClueList)}
        className="flex items-center gap-2 px-3 py-2 bg-ind-dark border border-ind-border rounded-sm text-sm hover:bg-ind-mid transition-colors"
      >
        <Search className="w-4 h-4" />
        <span>线索 ({availableClues.length})</span>
      </button>

      <AnimatePresence>
        {showClueList && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="absolute top-full right-0 mt-2 bg-ind-dark border border-ind-border rounded-sm p-4 max-w-sm z-40"
          >
            <h3 className="font-bold text-ind-orange mb-3">可用线索</h3>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {availableClues.map(clue => (
                <div key={clue.id} className="text-xs">
                  <div className="text-ind-gray">{clue.description}</div>
                  <div className="text-ind-muted">页面: {clue.page_url}</div>
                </div>
              ))}
              {availableClues.length === 0 && (
                <div className="text-ind-muted text-sm">
                  暂无可用线索
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}