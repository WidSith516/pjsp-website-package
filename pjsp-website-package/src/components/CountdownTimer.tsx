import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Clock, AlertTriangle, ChevronLeft, ChevronRight } from 'lucide-react'
import { NixieTimeDisplay } from './NixieTubeDisplay'

interface CountdownTimerProps {
  collapsed?: boolean
  position?: 'sidebar' | 'floating'
}

export default function CountdownTimer({ collapsed: initialCollapsed = false, position: positionType = 'floating' }: CountdownTimerProps) {
  const [timeLeft, setTimeLeft] = useState({ hours: 72, minutes: 0, seconds: 0 })
  const [isCollapsed, setIsCollapsed] = useState(initialCollapsed)
  const [isDragging, setIsDragging] = useState(false)
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 })
  const [position, setPosition] = useState({ x: 20, y: 120 })
  const timerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const cycleMs = 72 * 60 * 60 * 1000
    const epoch = new Date('2024-01-01T00:00:00Z').getTime()
    
    const updateTimer = () => {
      const now = Date.now()
      const elapsed = (now - epoch) % cycleMs
      const remaining = cycleMs - elapsed
      
      setTimeLeft({
        hours: Math.floor(remaining / (1000 * 60 * 60)),
        minutes: Math.floor((remaining % (1000 * 60 * 60)) / (1000 * 60)),
        seconds: Math.floor((remaining % (1000 * 60)) / 1000)
      })
    }

    updateTimer()
    const interval = setInterval(updateTimer, 1000)
    return () => clearInterval(interval)
  }, [])

  // 拖拽事件处理
  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isDragging) {
      e.preventDefault()
      setPosition({
        x: e.clientX - 50,
        y: e.clientY - 20
      })
    }
  }

  const handleMouseUp = () => {
    setIsDragging(false)
  }

  useEffect(() => {
    if (isDragging) {
      const handleGlobalMouseMove = (e: MouseEvent) => {
        setPosition({
          x: e.clientX - 50,
          y: e.clientY - 20
        })
      }
      
      document.addEventListener('mousemove', handleGlobalMouseMove)
      document.addEventListener('mouseup', handleGlobalMouseUp)
      
      return () => {
        document.removeEventListener('mousemove', handleGlobalMouseMove)
        document.removeEventListener('mouseup', handleGlobalMouseUp)
      }
    }
  }, [isDragging])

  const handleGlobalMouseUp = () => {
    setIsDragging(false)
  }

  const isLow = timeLeft.hours < 6
  const isCritical = timeLeft.hours < 1

  if (positionType === 'sidebar') {
    return (
      <div
        ref={timerRef}
        className={`fixed z-50 transition-all duration-300 ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
        style={{
          left: position.x,
          top: position.y,
        }}
        onMouseDown={handleMouseDown}
      >
        <SidebarTimer 
          timeLeft={timeLeft} 
          isLow={isLow} 
          isCritical={isCritical}
          isCollapsed={isCollapsed}
          onToggle={() => setIsCollapsed(!isCollapsed)}
        />
      </div>
    )
  }

  return (
    <motion.div
      ref={timerRef}
      initial={{ x: 100, opacity: 0 }}
      animate={{ 
        x: 0, 
        opacity: 1,
        left: positionType === 'floating' && !isDragging ? undefined : position.x || undefined,
        top: positionType === 'floating' && !isDragging ? undefined : position.y || undefined
      }}
      className={`fixed z-50 transition-all duration-300 ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
      style={{
        left: positionType === 'floating' && !isDragging ? 'auto' : position.x || 'auto',
        top: positionType === 'floating' && !isDragging ? '80px' : position.y || '80px',
        right: positionType === 'floating' && !isDragging ? '16px' : 'auto'
      }}
      onMouseDown={handleMouseDown}
    >
      <div 
        className={`bg-ind-dark border ${isLow ? 'border-ind-orange' : 'border-ind-border'} rounded-sm overflow-hidden backdrop-blur-sm cursor-pointer industrial-panel`}
        onClick={() => setIsCollapsed(!isCollapsed)}
      >
        <AnimatePresence mode="wait">
          {isCollapsed ? (
            <motion.div 
              key="collapsed"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="p-3 flex items-center gap-2"
            >
              <Clock className={`w-5 h-5 ${isLow ? 'text-ind-orange animate-pulse' : 'text-ind-muted'}`} />
              <span className={`font-mono text-sm ${isLow ? 'text-ind-orange' : 'text-ind-gray'}`}>
                {timeLeft.hours.toString().padStart(2, '0')}:{timeLeft.minutes.toString().padStart(2, '0')}
              </span>
              <ChevronLeft className="w-4 h-4 text-ind-muted" />
            </motion.div>
          ) : (
            <motion.div 
              key="expanded"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="p-4"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-1">
                  {isLow && <AlertTriangle className="w-3 h-3 text-ind-orange animate-pulse" />}
                  <span className="text-[10px] text-ind-muted font-mono tracking-wider">CYCLE REMAINING</span>
                </div>
                <ChevronRight className="w-4 h-4 text-ind-muted" />
              </div>
              
              {/* 辉光管显示 */}
              <NixieTimeDisplay 
                hours={timeLeft.hours} 
                minutes={timeLeft.minutes} 
                seconds={timeLeft.seconds}
                size="small"
              />
              
              {/* 进度条 */}
              <div className="mt-3 h-1.5 bg-ind-black rounded-sm overflow-hidden">
                <motion.div 
                  className={`h-full ${isCritical ? 'bg-ind-red' : isLow ? 'bg-ind-orange' : 'bg-ind-green'}`}
                  style={{ width: `${(timeLeft.hours / 72) * 100}%` }}
                  animate={isLow ? { opacity: [1, 0.6, 1] } : {}}
                  transition={{ duration: 0.5, repeat: Infinity }}
                />
              </div>

              {/* 状态指示 */}
              <div className="mt-2 flex items-center justify-between text-[10px]">
                <span className={`font-mono ${isCritical ? 'text-ind-red' : isLow ? 'text-ind-orange' : 'text-ind-muted'}`}>
                  {isCritical ? 'CRITICAL' : isLow ? 'WARNING' : 'STABLE'}
                </span>
                <span className="text-ind-muted font-mono">
                  DAY {Math.ceil((72 - timeLeft.hours) / 24) || 1}/3
                </span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  )
}

// 边栏版本
function SidebarTimer({ 
  timeLeft, 
  isLow, 
  isCritical,
  isCollapsed,
  onToggle
}: {
  timeLeft: { hours: number; minutes: number; seconds: number }
  isLow: boolean
  isCritical: boolean
  isCollapsed: boolean
  onToggle: () => void
}) {
  return (
    <div className="sidebar-timer bg-ind-dark border border-ind-border rounded-sm overflow-hidden backdrop-blur-sm industrial-panel">
      <button
        onClick={onToggle}
        className={`w-full p-3 flex items-center justify-between bg-ind-dark hover:bg-ind-mid transition-colors ${
          isLow ? 'border-ind-orange/50' : ''
        }`}
      >
        <div className="flex items-center gap-2">
          <Clock className={`w-4 h-4 ${isLow ? 'text-ind-orange' : 'text-ind-muted'}`} />
          <span className="text-xs text-ind-muted font-mono">CYCLE</span>
        </div>
        <span className={`font-mono text-sm font-bold ${
          isCritical ? 'text-ind-red' : isLow ? 'text-ind-orange' : 'text-ind-white'
        }`}>
          {timeLeft.hours.toString().padStart(2, '0')}:{timeLeft.minutes.toString().padStart(2, '0')}
        </span>
      </button>

      <AnimatePresence>
        {!isCollapsed && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="p-4 bg-ind-dark border border-t-0 border-ind-border rounded-b-sm">
              <NixieTimeDisplay 
                hours={timeLeft.hours} 
                minutes={timeLeft.minutes} 
                seconds={timeLeft.seconds}
                size="small"
              />
              
              <div className="mt-3 space-y-2">
                <div className="h-1 bg-ind-black rounded-full overflow-hidden">
                  <motion.div 
                    className={`h-full ${isCritical ? 'bg-ind-red' : isLow ? 'bg-ind-orange' : 'bg-ind-green'}`}
                    style={{ width: `${(timeLeft.hours / 72) * 100}%` }}
                  />
                </div>
                <div className="flex justify-between text-[10px] text-ind-muted font-mono">
                  <span>{isCritical ? 'CRITICAL' : isLow ? 'WARNING' : 'NOMINAL'}</span>
                  <span>DAY {Math.ceil((72 - timeLeft.hours) / 24) || 1}</span>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
