import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, CheckCircle, Zap, Search, Lock, Eye, Sparkles } from 'lucide-react'

interface DecryptionNotificationProps {
  isVisible: boolean
  onClose: () => void
  clueData: {
    name: string
    description: string
    contentValue: string
    type?: string
  }
}

export default function DecryptionNotification({ isVisible, onClose, clueData }: DecryptionNotificationProps) {
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    if (isVisible) {
      // 自动关闭定时器
      const timer = setTimeout(() => {
        onClose()
      }, 5000)

      // 进度条动画
      const progressInterval = setInterval(() => {
        setProgress(prev => {
          if (prev >= 100) {
            clearInterval(progressInterval)
            return 100
          }
          return prev + 2
        })
      }, 100)

      return () => {
        clearTimeout(timer)
        clearInterval(progressInterval)
      }
    }
  }, [isVisible, onClose])

  const getClueIcon = (type: string) => {
    const icons = {
      clue: <Search className="w-6 h-6" />,
      hidden_content: <Lock className="w-6 h-6" />,
      unlock_condition: <Eye className="w-6 h-6" />,
      year: <div className="w-6 h-6 flex items-center justify-center font-bold text-sm">📅</div>,
      code: <div className="w-6 h-6 flex items-center justify-center font-bold text-sm">🔢</div>,
      name: <div className="w-6 h-6 flex items-center justify-center font-bold text-sm">🏢</div>,
      location: <div className="w-6 h-6 flex items-center justify-center font-bold text-sm">📍</div>,
      document: <div className="w-6 h-6 flex items-center justify-center font-bold text-sm">📄</div>,
      experiment: <div className="w-6 h-6 flex items-center justify-center font-bold text-sm">🧪</div>,
      secret: <div className="w-6 h-6 flex items-center justify-center font-bold text-sm">🔒</div>,
      protocol: <div className="w-6 h-6 flex items-center justify-center font-bold text-sm">⚡</div>,
      password: <div className="w-6 h-6 flex items-center justify-center font-bold text-sm">🔑</div>,
      admin_code: <div className="w-6 h-6 flex items-center justify-center font-bold text-sm">👑</div>
    }
    return icons[type as keyof typeof icons] || <Zap className="w-6 h-6" />
  }

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0, y: -100, scale: 0.8 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -100, scale: 0.8 }}
          className="fixed top-4 right-4 z-50 max-w-sm"
        >
          <div className="bg-gradient-to-br from-ind-green/90 to-ind-green/70 backdrop-blur-md border border-ind-green/50 rounded-lg shadow-2xl overflow-hidden">
            {/* 头部 */}
            <div className="flex items-center justify-between p-4 border-b border-ind-green/30">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-ind-green/20 rounded-full">
                  <CheckCircle className="w-5 h-5 text-ind-green" />
                </div>
                <div>
                  <h3 className="font-bold text-ind-black">解密成功！</h3>
                  <p className="text-xs text-ind-black/70">线索已收集</p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-1 hover:bg-ind-green/20 rounded-full transition-colors"
              >
                <X className="w-4 h-4 text-ind-black" />
              </button>
            </div>

            {/* 内容 */}
            <div className="p-4">
              <div className="flex items-start gap-3 mb-3">
                <div className="p-2 bg-ind-green/20 rounded-lg flex-shrink-0">
                  {getClueIcon(clueData.type || 'clue')}
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="font-bold text-ind-black mb-1">{clueData.name}</h4>
                  <p className="text-sm text-ind-black/80 mb-2">{clueData.description}</p>
                  {clueData.contentValue && (
                    <div className="bg-ind-black/10 rounded p-2">
                      <p className="text-xs text-ind-black/70 mb-1">解码内容:</p>
                      <p className="font-mono text-sm text-ind-black font-bold">{clueData.contentValue}</p>
                    </div>
                  )}
                </div>
              </div>

              {/* 进度条 */}
              <div className="mt-3">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs text-ind-black/70">自动关闭</span>
                  <span className="text-xs text-ind-black/70">{Math.round((100 - progress) / 20)}s</span>
                </div>
                <div className="w-full bg-ind-black/20 rounded-full h-1.5">
                  <motion.div
                    className="h-full bg-ind-black rounded-full"
                    style={{ width: `${progress}%` }}
                    initial={{ width: 0 }}
                    animate={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            </div>

            {/* 底部特效 */}
            <div className="absolute inset-0 pointer-events-none">
              <motion.div
                className="absolute top-2 left-2"
                animate={{ 
                  scale: [1, 1.2, 1],
                  opacity: [0.5, 1, 0.5]
                }}
                transition={{ 
                  duration: 2,
                  repeat: Infinity,
                  ease: "easeInOut"
                }}
              >
                <Sparkles className="w-4 h-4 text-ind-black/30" />
              </motion.div>
              <motion.div
                className="absolute top-4 right-4"
                animate={{ 
                  scale: [1, 1.3, 1],
                  opacity: [0.3, 0.8, 0.3]
                }}
                transition={{ 
                  duration: 1.5,
                  repeat: Infinity,
                  ease: "easeInOut",
                  delay: 0.5
                }}
              >
                <Zap className="w-3 h-3 text-ind-black/40" />
              </motion.div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

// Hook for managing decryption notifications
export function useDecryptionNotification() {
  const [notifications, setNotifications] = useState<Array<{
    id: string
    clueData: {
      name: string
      description: string
      contentValue: string
      type?: string
    }
  }>>([])

  const showNotification = (clueData: {
    name: string
    description: string
    contentValue: string
    type?: string
  }) => {
    const id = Date.now().toString()
    setNotifications(prev => [...prev, { id, clueData }])
  }

  const hideNotification = (id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id))
  }

  return {
    notifications,
    showNotification,
    hideNotification
  }
}
