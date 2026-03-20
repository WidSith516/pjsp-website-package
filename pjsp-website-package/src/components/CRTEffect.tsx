import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Lock, AlertTriangle } from 'lucide-react'

interface CRTEffectProps {
  show: boolean
  message?: string
  title?: string
  onComplete?: () => void
  duration?: number
  redirectUrl?: string
}

export default function CRTEffect({ 
  show, 
  message = '您的权限级别不足以访问此内容',
  title = 'ACCESS DENIED',
  onComplete,
  duration = 3000,
  redirectUrl
}: CRTEffectProps) {
  const [flickerPhase, setFlickerPhase] = useState(0)

  useEffect(() => {
    if (!show) return
    
    const flickerInterval = setInterval(() => {
      setFlickerPhase(p => (p + 1) % 4)
    }, 150)

    const timer = setTimeout(() => {
      if (redirectUrl) {
        window.location.href = redirectUrl
      }
      onComplete?.()
    }, duration)

    return () => {
      clearInterval(flickerInterval)
      clearTimeout(timer)
    }
  }, [show, duration, redirectUrl, onComplete])

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] bg-black"
        >
          {/* CRT扫描线 */}
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
            <div 
              className="absolute inset-0"
              style={{
                background: 'repeating-linear-gradient(0deg, rgba(0,0,0,0.15) 0px, rgba(0,0,0,0.15) 1px, transparent 1px, transparent 2px)',
                animation: 'scanlines 0.1s linear infinite',
              }}
            />
          </div>

          {/* 动态扫描条 */}
          <motion.div
            className="absolute left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-ind-orange/50 to-transparent"
            animate={{ top: ['0%', '100%'] }}
            transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
          />

          {/* 屏幕闪烁效果 */}
          <div 
            className="absolute inset-0 transition-opacity duration-75"
            style={{
              backgroundColor: flickerPhase === 1 ? 'rgba(255,107,53,0.03)' : 
                              flickerPhase === 3 ? 'rgba(0,0,0,0.1)' : 'transparent'
            }}
          />

          {/* CRT边缘渐变 */}
          <div 
            className="absolute inset-0 pointer-events-none"
            style={{
              background: 'radial-gradient(ellipse at center, transparent 0%, transparent 60%, rgba(0,0,0,0.4) 100%)',
            }}
          />

          {/* 内容 */}
          <div className="absolute inset-0 flex flex-col items-center justify-center p-8">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="text-center"
            >
              {/* 图标 */}
              <motion.div
                animate={{ 
                  opacity: [1, 0.5, 1],
                  scale: [1, 1.05, 1]
                }}
                transition={{ duration: 1.5, repeat: Infinity }}
                className="mb-6"
              >
                <div className="w-20 h-20 mx-auto rounded-full border-2 border-ind-red flex items-center justify-center bg-ind-red/10">
                  <Lock className="w-10 h-10 text-ind-red" />
                </div>
              </motion.div>

              {/* 标题 */}
              <motion.h1
                className="text-4xl md:text-5xl font-display font-bold text-ind-red mb-4"
                style={{ 
                  textShadow: '0 0 20px rgba(229,62,62,0.5), 0 0 40px rgba(229,62,62,0.3)',
                }}
                animate={{ opacity: [1, 0.7, 1] }}
                transition={{ duration: 0.5, repeat: Infinity }}
              >
                {title}
              </motion.h1>

              {/* 消息 */}
              <p className="text-ind-gray font-mono text-lg mb-6 max-w-md mx-auto">
                {message}
              </p>

              {/* 警告条 */}
              <div className="flex items-center justify-center gap-2 text-ind-orange mb-8">
                <AlertTriangle className="w-5 h-5" />
                <span className="font-mono text-sm tracking-wider">SECURITY VIOLATION LOGGED</span>
                <AlertTriangle className="w-5 h-5" />
              </div>

              {/* 重定向提示 */}
              <motion.div
                animate={{ opacity: [0.5, 1, 0.5] }}
                transition={{ duration: 1, repeat: Infinity }}
                className="text-ind-muted font-mono text-sm"
              >
                <span className="inline-block w-2 h-4 bg-ind-orange mr-2 animate-pulse" />
                REDIRECTING TO SAFE ZONE...
              </motion.div>

              {/* 进度条 */}
              <div className="mt-6 w-64 h-1 bg-ind-dark rounded-full overflow-hidden mx-auto">
                <motion.div
                  className="h-full bg-ind-orange"
                  initial={{ width: '0%' }}
                  animate={{ width: '100%' }}
                  transition={{ duration: duration / 1000, ease: 'linear' }}
                />
              </div>
            </motion.div>
          </div>

          {/* 角落装饰 */}
          <div className="absolute top-4 left-4 text-ind-red font-mono text-xs opacity-50">
            ERR_ACCESS_DENIED
          </div>
          <div className="absolute top-4 right-4 text-ind-red font-mono text-xs opacity-50">
            CODE: 403
          </div>
          <div className="absolute bottom-4 left-4 text-ind-muted font-mono text-xs opacity-50">
            CSA SECURITY PROTOCOL v3.7
          </div>
          <div className="absolute bottom-4 right-4 text-ind-muted font-mono text-xs opacity-50">
            {new Date().toISOString()}
          </div>

          <style>{`
            @keyframes scanlines {
              0% { transform: translateY(0); }
              100% { transform: translateY(2px); }
            }
          `}</style>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

// 权限锁定内容包装器
interface PermissionGateProps {
  children: React.ReactNode
  requiredLevel: number
  currentLevel: number
  fallbackMessage?: string
  showCRT?: boolean
  redirectUrl?: string
}

export function PermissionGate({ 
  children, 
  requiredLevel, 
  currentLevel, 
  fallbackMessage,
  showCRT = true,
  redirectUrl = '/'
}: PermissionGateProps) {
  const [showEffect, setShowEffect] = useState(false)
  const hasAccess = currentLevel >= requiredLevel

  useEffect(() => {
    if (!hasAccess && showCRT) {
      setShowEffect(true)
    }
  }, [hasAccess, showCRT])

  if (hasAccess) {
    return <>{children}</>
  }

  return (
    <>
      <CRTEffect 
        show={showEffect}
        message={fallbackMessage || `需要权限级别 ${requiredLevel}，当前级别 ${currentLevel}`}
        redirectUrl={redirectUrl}
        onComplete={() => setShowEffect(false)}
      />
      
      {/* 锁定内容遮罩 */}
      <div className="relative">
        <div className="blur-sm opacity-30 pointer-events-none select-none">
          {children}
        </div>
        <div className="absolute inset-0 flex items-center justify-center bg-ind-black/60 backdrop-blur-sm">
          <div className="text-center p-6">
            <Lock className="w-12 h-12 text-ind-orange mx-auto mb-4" />
            <h3 className="font-display text-xl font-bold text-ind-orange mb-2">
              权限不足
            </h3>
            <p className="text-ind-muted text-sm mb-2">
              需要权限级别: <span className="text-ind-white font-bold">{requiredLevel}</span>
            </p>
            <p className="text-ind-muted text-sm">
              当前权限级别: <span className="text-ind-white font-bold">{currentLevel}</span>
            </p>
            <p className="text-ind-gray text-xs mt-4">
              请收集线索并在终端输入 UPGRADE_PERMISSION
            </p>
          </div>
        </div>
      </div>
    </>
  )
}
