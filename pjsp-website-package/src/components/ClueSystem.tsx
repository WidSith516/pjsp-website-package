import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, CheckCircle, Lock, Sparkles } from 'lucide-react'
import { api } from '../lib/api'

export interface PageClue {
  id: string
  page_url: string
  clue_type: 'text' | 'image' | 'document' | 'link' | 'hidden'
  clue_content: string
  position_x: number
  position_y: number
  required_level: number
  is_collectible: boolean
  hint_text?: string
}

interface ClueSystemProps {
  pageUrl: string
  userLevel?: number
  sessionId: string
  onClueCollected?: (clue: PageClue) => void
}

export default function ClueSystem({ pageUrl, userLevel = 1, sessionId, onClueCollected }: ClueSystemProps) {
  const [clues, setClues] = useState<PageClue[]>([])
  const [collectedIds, setCollectedIds] = useState<string[]>([])
  const [showNotification, setShowNotification] = useState<PageClue | null>(null)

  const fetchClues = useCallback(async () => {
    const [clueList, collectedList] = await Promise.all([
      api.get<PageClue[]>(`/clues/page?page_url=${encodeURIComponent(pageUrl)}`),
      api.get<{ clue_id: string }[]>(`/clues/collected?session_id=${encodeURIComponent(sessionId)}`).catch(() => []),
    ])
    
    if (clueList) setClues(clueList)
    if (collectedList) setCollectedIds(collectedList.map(c => c.clue_id))
  }, [pageUrl, sessionId])

  useEffect(() => { fetchClues() }, [fetchClues])

  const collectClue = async (clue: PageClue) => {
    if (collectedIds.includes(clue.id)) return
    if (clue.required_level > userLevel) return
    
    await api.post('/clues/collect', {
      session_id: sessionId,
      clue_id: clue.id
    })
    
    setCollectedIds(prev => [...prev, clue.id])
    setShowNotification(clue)
    onClueCollected?.(clue)
    
    setTimeout(() => setShowNotification(null), 3000)
  }

  return (
    <>
      {/* 线索点 */}
      {clues.filter(c => c.is_collectible).map(clue => {
        const isCollected = collectedIds.includes(clue.id)
        const canCollect = clue.required_level <= userLevel
        
        return (
          <ClueMarker
            key={clue.id}
            clue={clue}
            isCollected={isCollected}
            canCollect={canCollect}
            onClick={() => collectClue(clue)}
          />
        )
      })}

      {/* 收集通知 */}
      <AnimatePresence>
        {showNotification && (
          <ClueNotification clue={showNotification} onClose={() => setShowNotification(null)} />
        )}
      </AnimatePresence>
    </>
  )
}

// 线索标记组件
function ClueMarker({ clue, isCollected, canCollect, onClick }: {
  clue: PageClue
  isCollected: boolean
  canCollect: boolean
  onClick: () => void
}) {
  const [isHovered, setIsHovered] = useState(false)

  const Icon = isCollected ? CheckCircle : canCollect ? Search : Lock
  const color = isCollected ? 'text-ind-green' : canCollect ? 'text-ind-orange' : 'text-ind-red'
  const bgColor = isCollected ? 'bg-ind-green/20' : canCollect ? 'bg-ind-orange/20' : 'bg-ind-red/20'

  return (
    <motion.div
      className="absolute z-30"
      style={{ left: `${clue.position_x}%`, top: `${clue.position_y}%` }}
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <motion.button
        onClick={onClick}
        disabled={isCollected || !canCollect}
        className={`w-8 h-8 rounded-full border-2 flex items-center justify-center transition-all ${bgColor} ${
          isCollected ? 'border-ind-green cursor-default' : 
          canCollect ? 'border-ind-orange cursor-pointer hover:scale-110' : 
          'border-ind-red cursor-not-allowed'
        }`}
        animate={!isCollected && canCollect ? {
          boxShadow: ['0 0 5px rgba(221,107,32,0.3)', '0 0 15px rgba(221,107,32,0.6)', '0 0 5px rgba(221,107,32,0.3)']
        } : {}}
        transition={{ duration: 2, repeat: Infinity }}
        whileHover={canCollect && !isCollected ? { scale: 1.2 } : {}}
        whileTap={canCollect && !isCollected ? { scale: 0.9 } : {}}
      >
        <Icon className={`w-4 h-4 ${color}`} />
      </motion.button>

      {/* 提示框 */}
      <AnimatePresence>
        {isHovered && (
          <motion.div
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 5 }}
            className="absolute left-1/2 -translate-x-1/2 top-full mt-2 z-40"
          >
            <div className="px-3 py-2 bg-ind-dark border border-ind-border rounded-sm whitespace-nowrap text-xs">
              {isCollected ? (
                <span className="text-ind-green">已收集</span>
              ) : canCollect ? (
                <span className="text-ind-orange">{clue.hint_text || '点击收集线索'}</span>
              ) : (
                <span className="text-ind-red">需要权限级别 {clue.required_level}</span>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

// 收集通知组件
function ClueNotification({ clue, onClose }: { clue: PageClue; onClose: () => void }) {
  return (
    <motion.div
      initial={{ y: -100, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: -100, opacity: 0 }}
      className="fixed top-20 left-1/2 -translate-x-1/2 z-50"
    >
      <div className="px-6 py-4 bg-ind-dark border border-ind-green rounded-sm industrial-lighting flex items-center gap-4">
        <div className="w-10 h-10 rounded-full bg-ind-green/20 flex items-center justify-center">
          <Sparkles className="w-5 h-5 text-ind-green" />
        </div>
        <div>
          <p className="text-ind-green font-bold text-sm">线索已收集!</p>
          <p className="text-ind-muted text-xs mt-1">{clue.clue_content.substring(0, 50)}...</p>
        </div>
        <button onClick={onClose} className="text-ind-muted hover:text-ind-white">
          &times;
        </button>
      </div>
    </motion.div>
  )
}

// 线索收集进度组件
export function ClueProgress({ collected, total, className = '' }: {
  collected: number
  total: number
  className?: string
}) {
  const percentage = total > 0 ? (collected / total) * 100 : 0

  return (
    <div className={`clue-progress ${className}`}>
      <div className="flex items-center justify-between text-xs mb-1">
        <span className="text-ind-muted font-mono">CLUES COLLECTED</span>
        <span className="text-ind-orange font-bold">{collected}/{total}</span>
      </div>
      <div className="h-1.5 bg-ind-black rounded-full overflow-hidden">
        <motion.div
          className="h-full bg-gradient-to-r from-ind-orange to-ind-green"
          initial={{ width: 0 }}
          animate={{ width: `${percentage}%` }}
          transition={{ duration: 0.5 }}
        />
      </div>
    </div>
  )
}
