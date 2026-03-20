import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { usePermission } from '../hooks/usePermission'
import { supabase } from '../lib/supabase'
import { Search, Eye, Lock, Unlock, MapPin } from 'lucide-react'

interface ClueData {
  clue_index: string
  clue_name: string
  clue_description: string
  content_type: string
  content_value: string
  page_url: string
  is_unlocked: boolean
  unlocked_at?: string
  position_data?: { x: number; y: number }
}

interface ClueTrackerProps {
  pageId?: string
  showMap?: boolean
  compact?: boolean
}

export default function ClueTracker({ pageId, showMap = false, compact = false }: ClueTrackerProps) {
  const { sessionId } = usePermission()
  const [allClues, setAllClues] = useState<ClueData[]>([])
  const [userClues, setUserClues] = useState<ClueData[]>([])
  const [notification, setNotification] = useState<{
    show: boolean
    clueName: string
    clueDescription: string
  }>({ show: false, clueName: '', clueDescription: '' })

  useEffect(() => {
    loadClues()
    loadUserClues()
    
    // 监听线索发现事件
    const handleClueDiscovered = (event: CustomEvent) => {
      const { clueName, clueDescription } = event.detail
      setNotification({
        show: true,
        clueName,
        clueDescription
      })
      
      // 3秒后自动隐藏通知
      setTimeout(() => {
        setNotification(prev => ({ ...prev, show: false }))
      }, 3000)
      
      // 重新加载用户线索
      loadUserClues()
    }

    window.addEventListener('clueDiscovered', handleClueDiscovered as EventListener)
    return () => {
      window.removeEventListener('clueDiscovered', handleClueDiscovered as EventListener)
    }
  }, [sessionId])

  const loadClues = async () => {
    try {
      const { data, error } = await supabase
        .from('clue_tracking')
        .select('*')
        .is('session_id', null) // 全局线索配置
        .order('clue_index')

      if (data && !error) {
        setAllClues(data)
      } else {
        // 如果数据库没有数据，使用默认线索
        console.log('使用默认线索数据')
        setAllClues([
          {
            clue_index: 'CLUE_001',
            clue_name: '成立年份',
            clue_description: '发现项目成立的关键年份信息',
            content_type: 'year',
            content_value: '1972',
            page_url: '/wiki/space-history',
            is_unlocked: false,
            position_data: { x: 0.6, y: 0.5 }
          },
          {
            clue_index: 'CLUE_002',
            clue_name: '项目编号',
            clue_description: '找到项目的官方编号',
            content_type: 'code',
            content_value: 'PJSP-1972',
            page_url: '/wiki/space-history',
            is_unlocked: false,
            position_data: { x: 0.4, y: 0.3 }
          },
          {
            clue_index: 'CLUE_009',
            clue_name: '密码',
            clue_description: '终端解锁密码',
            content_type: 'password',
            content_value: 'SPECTRUM-47',
            page_url: '/wiki/experiments',
            is_unlocked: false,
            position_data: { x: 0.75, y: 0.25 }
          }
        ])
      }
    } catch (error) {
      console.error('Error loading clues:', error)
      // 出错时使用默认线索数据
      setAllClues([
        {
          clue_index: 'CLUE_001',
          clue_name: '成立年份',
          clue_description: '发现项目成立的关键年份信息',
          content_type: 'year',
          content_value: '1972',
          page_url: '/wiki/space-history',
          is_unlocked: false,
          position_data: { x: 0.6, y: 0.5 }
        }
      ])
    }
  }

  const loadUserClues = async () => {
    try {
      const { data, error } = await supabase
        .from('clue_tracking')
        .select('*')
        .eq('session_id', sessionId)
        .eq('is_unlocked', true)
        .order('unlocked_at', { ascending: false })

      if (data && !error) {
        setUserClues(data)
      }
    } catch (error) {
      console.error('Error loading user clues:', error)
    }
  }

  const getClueTypeIcon = (type: string) => {
    switch (type) {
      case 'year': return '📅'
      case 'code': return '🔢'
      case 'name': return '🏢'
      case 'location': return '📍'
      case 'document': return '📄'
      case 'experiment': return '🧪'
      case 'secret': return '🔒'
      case 'protocol': return '⚡'
      case 'password': return '🔑'
      case 'admin_code': return '👑'
      default: return '🔍'
    }
  }

  const getClueTypeColor = (type: string) => {
    switch (type) {
      case 'year': return 'text-ind-blue'
      case 'code': return 'text-ind-green'
      case 'name': return 'text-ind-orange'
      case 'location': return 'text-ind-red'
      case 'document': return 'text-ind-purple'
      case 'experiment': return 'text-ind-yellow'
      case 'secret': return 'text-ind-red'
      case 'protocol': return 'text-ind-cyan'
      case 'password': return 'text-ind-magenta'
      case 'admin_code': return 'text-ind-gold'
      default: return 'text-ind-gray'
    }
  }

  if (compact) {
    return (
      <div className="clue-tracker-compact">
        <div className="flex items-center gap-2 text-sm">
          <Search className="w-4 h-4 text-ind-orange" />
          <span className="text-ind-gray">已收集线索:</span>
          <span className="font-mono text-ind-white">{userClues.length}</span>
          <span className="text-ind-muted">/ {allClues.length}</span>
        </div>
      </div>
    )
  }

  return (
    <div className="clue-tracker">
      {/* 线索发现通知 */}
      <AnimatePresence>
        {notification.show && (
          <motion.div
            initial={{ opacity: 0, y: -50, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -50, scale: 0.8 }}
            className="fixed top-20 right-4 bg-ind-green/95 text-ind-black p-4 rounded-sm border border-ind-green z-50 shadow-lg max-w-sm"
          >
            <div className="flex items-center gap-2 mb-2">
              <Unlock className="w-5 h-5" />
              <span className="font-bold">线索发现！</span>
            </div>
            <div className="text-sm">
              <div className="font-mono text-ind-black">{notification.clueName}</div>
              <div className="text-ind-gray text-xs mt-1">{notification.clueDescription}</div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="bg-ind-dark border border-ind-border rounded-sm p-4">
        <h3 className="font-display text-lg font-bold text-ind-orange mb-4 flex items-center gap-2">
          <Search className="w-5 h-5" />
          线索追踪系统
        </h3>

        {/* 进度统计 */}
        <div className="mb-6">
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm text-ind-gray">收集进度</span>
            <span className="text-sm font-mono text-ind-white">
              {userClues.length} / {allClues.length}
            </span>
          </div>
          <div className="h-2 bg-ind-mid rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-gradient-to-r from-ind-orange to-ind-red"
              initial={{ width: 0 }}
              animate={{ width: `${(userClues.length / allClues.length) * 100}%` }}
              transition={{ duration: 0.5 }}
            />
          </div>
        </div>

        {/* 线索列表 */}
        <div className="space-y-3 max-h-64 overflow-y-auto">
          {allClues.map((clue) => {
            const isUnlocked = userClues.some(userClue => userClue.clue_index === clue.clue_index)
            
            return (
              <motion.div
                key={clue.clue_index}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                className={`flex items-center gap-3 p-3 rounded-sm border transition-all ${
                  isUnlocked 
                    ? 'bg-ind-green/10 border-ind-green/30' 
                    : 'bg-ind-dark border-ind-border'
                }`}
              >
                <div className="flex-shrink-0">
                  {isUnlocked ? (
                    <Unlock className="w-5 h-5 text-ind-green" />
                  ) : (
                    <Lock className="w-5 h-5 text-ind-muted" />
                  )}
                </div>
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-lg">{getClueTypeIcon(clue.content_type)}</span>
                    <span className={`font-mono text-sm ${getClueTypeColor(clue.content_type)}`}>
                      {clue.clue_index}
                    </span>
                    <span className="text-ind-white font-bold text-sm">{clue.clue_name}</span>
                  </div>
                  
                  <div className="text-xs text-ind-gray mt-1">
                    {clue.clue_description}
                  </div>
                  
                  {isUnlocked && (
                    <div className="text-xs text-ind-green mt-1">
                      内容: {clue.content_value}
                    </div>
                  )}
                  
                  <div className="flex items-center gap-2 mt-2">
                    <MapPin className="w-3 h-3 text-ind-muted" />
                    <span className="text-xs text-ind-muted">{clue.page_url}</span>
                  </div>
                </div>
                
                {isUnlocked && clue.unlocked_at && (
                  <div className="text-xs text-ind-green">
                    {new Date(clue.unlocked_at).toLocaleDateString()}
                  </div>
                )}
              </motion.div>
            )
          })}
        </div>

        {userClues.length === 0 && (
          <div className="text-center py-8 text-ind-muted">
            <Eye className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p>暂无已收集的线索</p>
            <p className="text-xs mt-1">探索页面以发现隐藏线索</p>
          </div>
        )}
      </div>
    </div>
  )
}
