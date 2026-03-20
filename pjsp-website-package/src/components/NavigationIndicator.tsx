import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Home, BookOpen, Terminal, Image, ChevronRight } from 'lucide-react'

interface Section {
  id: string
  label: string
  icon: React.ComponentType<{ className?: string }>
  path?: string
}

interface NavigationIndicatorProps {
  sections?: Section[]
  currentSection?: string
  onNavigate?: (sectionId: string) => void
  position?: 'left' | 'right'
}

const defaultSections: Section[] = [
  { id: 'home', label: '主页', icon: Home, path: '/' },
  { id: 'wiki', label: '知识库', icon: BookOpen, path: '/pjsp/wiki' },
  { id: 'terminal', label: '终端', icon: Terminal, path: '/pjsp/terminal' },
  { id: 'gallery', label: '档案库', icon: Image, path: '/pjsp/gallery' },
]

export default function NavigationIndicator({ 
  sections = defaultSections,
  currentSection = 'home',
  onNavigate,
  position = 'left'
}: NavigationIndicatorProps) {
  const [hoveredSection, setHoveredSection] = useState<string | null>(null)
  const [isExpanded, setIsExpanded] = useState(false)

  const currentIndex = sections.findIndex(s => s.id === currentSection)

  const handleClick = (section: Section) => {
    if (onNavigate) {
      onNavigate(section.id)
    } else if (section.path) {
      window.location.href = section.path
    }
  }

  return (
    <motion.div
      initial={{ x: position === 'left' ? -100 : 100, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      transition={{ delay: 0.5 }}
      className={`fixed top-1/2 -translate-y-1/2 z-40 ${position === 'left' ? 'left-4' : 'right-4'}`}
      onMouseEnter={() => setIsExpanded(true)}
      onMouseLeave={() => setIsExpanded(false)}
    >
      <div className="relative">
        {/* 垂直连接线 */}
        <div className="absolute left-1/2 -translate-x-1/2 top-4 bottom-4 w-px bg-ind-border/50" />
        
        {/* 当前位置指示器 */}
        <motion.div
          className="absolute left-1/2 -translate-x-1/2 w-3 h-3 bg-ind-orange rounded-full"
          style={{ boxShadow: '0 0 10px rgba(221,107,32,0.6)' }}
          animate={{ 
            top: `${(currentIndex / (sections.length - 1)) * 100}%`,
          }}
          transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        />

        {/* 导航点 */}
        <div className="flex flex-col gap-8">
          {sections.map((section, index) => {
            const Icon = section.icon
            const isActive = section.id === currentSection
            const isHovered = hoveredSection === section.id

            return (
              <motion.div
                key={section.id}
                className="relative flex items-center"
                onMouseEnter={() => setHoveredSection(section.id)}
                onMouseLeave={() => setHoveredSection(null)}
              >
                {/* 指示点 */}
                <motion.button
                  onClick={() => handleClick(section)}
                  className={`w-10 h-10 rounded-full border-2 flex items-center justify-center transition-all duration-300 ${
                    isActive 
                      ? 'border-ind-orange bg-ind-orange/20 industrial-lighting' 
                      : 'border-ind-border bg-ind-dark hover:border-ind-muted'
                  }`}
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-ind-orange' : 'text-ind-muted'}`} />
                </motion.button>

                {/* 展开标签 */}
                <motion.div
                  initial={{ opacity: 0, x: position === 'left' ? -10 : 10 }}
                  animate={{ 
                    opacity: isExpanded || isHovered ? 1 : 0,
                    x: isExpanded || isHovered ? 0 : (position === 'left' ? -10 : 10)
                  }}
                  className={`absolute ${position === 'left' ? 'left-14' : 'right-14'} whitespace-nowrap`}
                >
                  <div className={`px-3 py-1.5 bg-ind-dark border border-ind-border rounded-sm flex items-center gap-2 ${
                    isActive ? 'border-ind-orange/50' : ''
                  }`}>
                    {position === 'right' && (
                      <ChevronRight className={`w-3 h-3 ${isActive ? 'text-ind-orange' : 'text-ind-muted'}`} />
                    )}
                    <span className={`text-xs font-mono ${isActive ? 'text-ind-orange' : 'text-ind-gray'}`}>
                      {section.label}
                    </span>
                    {position === 'left' && (
                      <ChevronRight className={`w-3 h-3 rotate-180 ${isActive ? 'text-ind-orange' : 'text-ind-muted'}`} />
                    )}
                  </div>
                </motion.div>
              </motion.div>
            )
          })}
        </div>

        {/* 刻度标记 */}
        <div className="absolute -left-3 top-0 bottom-0 w-2">
          {Array.from({ length: 11 }).map((_, i) => (
            <div
              key={i}
              className={`absolute w-full h-px ${i % 5 === 0 ? 'bg-ind-border' : 'bg-ind-border/30'}`}
              style={{ top: `${i * 10}%` }}
            />
          ))}
        </div>
      </div>
    </motion.div>
  )
}

// 简化版本 - 只显示点
export function MinimalNavigationIndicator({ 
  totalSections = 4,
  currentIndex = 0,
  position = 'right'
}: {
  totalSections?: number
  currentIndex?: number
  position?: 'left' | 'right'
}) {
  return (
    <div className={`fixed top-1/2 -translate-y-1/2 z-40 ${position === 'left' ? 'left-4' : 'right-4'}`}>
      <div className="flex flex-col gap-3">
        {Array.from({ length: totalSections }).map((_, i) => (
          <motion.div
            key={i}
            className={`w-2 h-2 rounded-full transition-all duration-300 ${
              i === currentIndex 
                ? 'bg-ind-orange scale-125' 
                : 'bg-ind-border hover:bg-ind-muted'
            }`}
            style={i === currentIndex ? { boxShadow: '0 0 8px rgba(221,107,32,0.6)' } : {}}
            whileHover={{ scale: 1.3 }}
          />
        ))}
      </div>
    </div>
  )
}
