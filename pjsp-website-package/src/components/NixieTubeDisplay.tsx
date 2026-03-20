import { motion } from 'framer-motion'

interface NixieTubeProps {
  value: string
  size?: 'small' | 'medium' | 'large'
  glow?: boolean
  label?: string
}

const sizeConfig = {
  small: { tube: 'w-8 h-12', digit: 'text-lg', gap: 'gap-0.5' },
  medium: { tube: 'w-10 h-14', digit: 'text-2xl', gap: 'gap-1' },
  large: { tube: 'w-14 h-20', digit: 'text-4xl', gap: 'gap-1.5' },
}

export default function NixieTubeDisplay({ value, size = 'medium', glow = true, label }: NixieTubeProps) {
  const config = sizeConfig[size]
  
  return (
    <div className="nixie-container">
      {label && (
        <div className="text-[10px] text-ind-muted font-mono tracking-wider mb-2 text-center">
          {label}
        </div>
      )}
      <div className={`nixie-tube-display inline-flex ${config.gap}`}>
        {value.split('').map((char, index) => (
          <motion.div
            key={index}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: index * 0.05 }}
            className={`nixie-bulb ${config.tube} relative`}
          >
            {/* 玻璃管外框 */}
            <div className="absolute inset-0 rounded-sm bg-gradient-to-b from-gray-800/50 to-gray-900/80 border border-gray-600/50" />
            
            {/* 内部黑色背景 */}
            <div className="absolute inset-[2px] bg-[#0a0a0a] rounded-[2px] overflow-hidden">
              {/* 网格纹理 */}
              <div className="absolute inset-0 opacity-20 bg-[repeating-linear-gradient(0deg,transparent,transparent_2px,rgba(255,107,53,0.1)_2px,rgba(255,107,53,0.1)_3px)]" />
              
              {/* 数字显示 */}
              <div className={`absolute inset-0 flex items-center justify-center ${config.digit} font-bold font-display`}>
                <span 
                  className="text-[#ff6b35] relative z-10"
                  style={{
                    textShadow: glow ? '0 0 8px #ff6b35, 0 0 15px #ff6b35, 0 0 25px rgba(255,107,53,0.5)' : 'none'
                  }}
                >
                  {char}
                </span>
              </div>
              
              {/* 辉光效果 */}
              {glow && (
                <motion.div 
                  className="absolute inset-0 bg-radial-gradient pointer-events-none"
                  style={{
                    background: 'radial-gradient(circle at center, rgba(255,107,53,0.25) 0%, transparent 60%)'
                  }}
                  animate={{ opacity: [0.8, 1, 0.8] }}
                  transition={{ duration: 2, repeat: Infinity }}
                />
              )}
            </div>
            
            {/* 顶部高光 */}
            <div className="absolute top-[2px] left-[4px] right-[4px] h-[3px] bg-gradient-to-r from-transparent via-white/10 to-transparent rounded-t-sm" />
            
            {/* 底部电极 */}
            <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1 h-2 bg-gray-600 rounded-b-full" />
          </motion.div>
        ))}
      </div>
      
      {/* 底座 */}
      <div className="nixie-base mt-1 h-1.5 bg-gradient-to-r from-gray-700 via-gray-600 to-gray-700 rounded-sm mx-auto" 
           style={{ width: `${value.length * (size === 'small' ? 36 : size === 'medium' ? 44 : 60)}px` }} />
    </div>
  )
}

// 带冒号分隔的时间显示
export function NixieTimeDisplay({ hours, minutes, seconds, size = 'medium', label }: {
  hours: number
  minutes: number
  seconds: number
  size?: 'small' | 'medium' | 'large'
  label?: string
}) {
  const formatNum = (n: number) => n.toString().padStart(2, '0')
  
  const Separator = () => (
    <div className="flex flex-col items-center justify-center gap-1.5 px-1">
      <motion.div 
        className="w-1.5 h-1.5 bg-[#ff6b35] rounded-full"
        animate={{ opacity: [1, 0.3, 1] }}
        transition={{ duration: 1, repeat: Infinity }}
        style={{ boxShadow: '0 0 6px #ff6b35' }}
      />
      <motion.div 
        className="w-1.5 h-1.5 bg-[#ff6b35] rounded-full"
        animate={{ opacity: [1, 0.3, 1] }}
        transition={{ duration: 1, repeat: Infinity, delay: 0.5 }}
        style={{ boxShadow: '0 0 6px #ff6b35' }}
      />
    </div>
  )
  
  return (
    <div className="nixie-time-display">
      {label && (
        <div className="text-[10px] text-ind-muted font-mono tracking-wider mb-2 text-center">
          {label}
        </div>
      )}
      <div className="flex items-center justify-center">
        <NixieTubeDisplay value={formatNum(hours)} size={size} />
        <Separator />
        <NixieTubeDisplay value={formatNum(minutes)} size={size} />
        <Separator />
        <NixieTubeDisplay value={formatNum(seconds)} size={size} />
      </div>
    </div>
  )
}
