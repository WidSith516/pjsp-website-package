import { useState, useEffect, useCallback, createContext, useContext, ReactNode } from 'react'
import { supabase } from '../lib/supabase'
import { isMockEnabled } from '../lib/env'

interface PermissionContextType {
  sessionId: string
  userLevel: number
  collectedClues: string[]
  totalClues: number
  refreshPermission: () => Promise<void>
  upgradePermission: (newLevel: number, cluesUsed: string[]) => Promise<boolean>
  checkPermission: (requiredLevel: number) => boolean
  addClue: (clueId: string) => Promise<boolean>
  getLevelInfo: () => { name: string; description: string; accessText: string }
}

const PermissionContext = createContext<PermissionContextType | null>(null)

export function PermissionProvider({ children }: { children: ReactNode }) {
  const [sessionId] = useState(() => {
    let id = sessionStorage.getItem('pjsp_session')
    if (!id) {
      id = crypto.randomUUID()
      sessionStorage.setItem('pjsp_session', id)
    }
    return id
  })

  const [userLevel, setUserLevel] = useState(1)
  const [collectedClues, setCollectedClues] = useState<string[]>([])
  const [totalClues, setTotalClues] = useState(0)

  const [mockUserLevel, setMockUserLevel] = useState(1)
  const [mockCollectedClues, setMockCollectedClues] = useState<string[]>([])
  const [mockTotalClues, setMockTotalClues] = useState(20)

  const refreshPermission = useCallback(async () => {
    try {
      if (isMockEnabled) {
        setUserLevel(mockUserLevel)
        setCollectedClues(mockCollectedClues)
        setTotalClues(mockTotalClues)
        return
      }

      const { data: levelData, error: levelError } = await supabase
        .from('user_permission_levels')
        .select('level')
        .eq('user_id', sessionId)
        .order('granted_at', { ascending: false })
        .limit(1)
        .maybeSingle()

      if (levelError && levelError.code !== 'PGRST116') {
        console.error('Error fetching user level:', levelError)
      }

      if (levelData) {
        setUserLevel(levelData.level)
      }

      const { data: cluesData, error: cluesError } = await supabase
        .from('collected_clues')
        .select('clue_id')
        .eq('session_id', sessionId)

      if (cluesError) {
        console.error('Error fetching collected clues:', cluesError)
      }

      if (cluesData) {
        setCollectedClues(cluesData.map(c => c.clue_id))
      }

      const { count, error: countError } = await supabase
        .from('page_clues')
        .select('*', { count: 'exact', head: true })
        .eq('is_collectible', true)

      if (countError) {
        console.error('Error fetching total clues:', countError)
      }

      setTotalClues(count || 0)
    } catch (error) {
      console.error('Error in refreshPermission:', error)
    }
  }, [sessionId, mockUserLevel, mockCollectedClues, mockTotalClues])

  useEffect(() => {
    refreshPermission()
  }, [refreshPermission])

  const upgradePermission = async (newLevel: number, cluesUsed: string[]): Promise<boolean> => {
    try {
      if (isMockEnabled) {
        if (newLevel <= mockUserLevel) return false
        setMockUserLevel(newLevel)
        setUserLevel(newLevel)
        return true
      }

      await supabase.from('permission_upgrade_logs').insert({
        session_id: sessionId,
        old_level: userLevel,
        new_level: newLevel,
        upgrade_method: 'arg_command',
        clues_used: cluesUsed
      })

      const { data: existingLevel } = await supabase
        .from('user_permission_levels')
        .select('id')
        .eq('user_id', sessionId)
        .single()

      if (existingLevel) {
        await supabase
          .from('user_permission_levels')
          .update({ level: newLevel, granted_at: new Date().toISOString() })
          .eq('id', existingLevel.id)
      } else {
        await supabase.from('user_permission_levels').insert({
          user_id: sessionId,
          level: newLevel,
          description: 'Upgraded via ARG terminal'
        })
      }

      setUserLevel(newLevel)
      return true
    } catch (error) {
      console.error('Permission upgrade failed:', error)
      return false
    }
  }

  const checkPermission = (requiredLevel: number): boolean => {
    return userLevel >= requiredLevel
  }

  const addClue = async (clueId: string): Promise<boolean> => {
    try {
      if (collectedClues.includes(clueId)) return false

      if (isMockEnabled) {
        setMockCollectedClues(prev => (prev.includes(clueId) ? prev : [...prev, clueId]))
        setCollectedClues(prev => (prev.includes(clueId) ? prev : [...prev, clueId]))
        return true
      }

      const { error } = await supabase
        .from('collected_clues')
        .insert({
          session_id: sessionId,
          clue_id: clueId
        })

      if (error) {
        console.error('Failed to add clue:', error)
        return false
      }

      setCollectedClues(prev => [...prev, clueId])
      return true
    } catch (error) {
      console.error('Error adding clue:', error)
      return false
    }
  }

  const getLevelInfo = () => {
    const levelInfo = getPermissionLevelInfo(userLevel)
    return {
      name: levelInfo.name,
      description: levelInfo.description,
      accessText: levelInfo.accessText
    }
  }

  return (
    <PermissionContext.Provider value={{
      sessionId,
      userLevel,
      collectedClues,
      totalClues,
      refreshPermission,
      upgradePermission,
      checkPermission,
      addClue,
      getLevelInfo
    }}>
      {children}
    </PermissionContext.Provider>
  )
}

export function usePermission() {
  const context = useContext(PermissionContext)
  if (!context) {
    throw new Error('usePermission must be used within PermissionProvider')
  }
  return context
}

// 权限等级定义
export const PERMISSION_LEVELS = {
  GUEST: { 
    level: 1, 
    name: '访客', 
    nameEn: 'Guest', 
    description: '基础访问权限，可查看公开档案',
    color: 'text-ind-muted border-ind-border',
    accessText: '公开档案'
  },
  INTERN: { 
    level: 2, 
    name: '实习生', 
    nameEn: 'Intern', 
    description: '初步研究权限，可访问分类档案',
    color: 'text-ind-blue border-ind-blue',
    accessText: '分类档案'
  },
  EXPLORER: { 
    level: 3, 
    name: '探险员', 
    nameEn: 'Explorer', 
    description: '深度探索权限，可访问机密档案',
    color: 'text-ind-green border-ind-green',
    accessText: '机密档案'
  },
  TECHNICIAN: { 
    level: 4, 
    name: '技术员', 
    nameEn: 'Technician', 
    description: '技术操作权限，可访问绝密档案',
    color: 'text-ind-orange border-ind-orange',
    accessText: '绝密档案'
  },
  ENGINEER: { 
    level: 5, 
    name: '工程师', 
    nameEn: 'Engineer', 
    description: '最高管理权限，可访问核心机密',
    color: 'text-ind-red border-ind-red',
    accessText: '核心机密'
  }
} as const

// 权限升级配置
export interface PermissionUpgradeConfig {
  targetLevel: number
  requiredClueCount: number
  requiredClueIds?: string[]
  command: string
  successMessage: string
  successMessageEn: string
  title: string
  titleEn: string
  requirements: string[]
  requirementsEn: string[]
}

export const UPGRADE_CONFIGS: PermissionUpgradeConfig[] = [
  {
    targetLevel: 2,
    requiredClueCount: 3,
    command: 'UPGRADE_PERMISSION',
    successMessage: '权限升级成功！您现在可以访问分类级别的档案。',
    successMessageEn: 'Permission upgraded successfully! You can now access CLASSIFIED level archives.',
    title: '获得实习生权限',
    titleEn: 'Intern Permission Granted',
    requirements: ['收集3个线索', '完成初步接触'],
    requirementsEn: ['Collect 3 clues', 'Complete initial contact']
  },
  {
    targetLevel: 3,
    requiredClueCount: 6,
    command: 'OVERRIDE_SECURITY',
    successMessage: '高级权限解锁！您现在可以访问机密级别的档案。',
    successMessageEn: 'Advanced clearance unlocked! You can now access SECRET level archives.',
    title: '获得探险员权限',
    titleEn: 'Explorer Permission Granted',
    requirements: ['收集6个线索', '分析月球数据', '检测异常读数'],
    requirementsEn: ['Collect 6 clues', 'Analyze lunar data', 'Detect anomaly readings']
  },
  {
    targetLevel: 4,
    requiredClueCount: 10,
    command: 'TECHNICAL_CLEARANCE',
    successMessage: '技术权限已激活！您现在可以访问绝密级别的档案。',
    successMessageEn: 'Technical clearance activated! You can now access TOP SECRET level archives.',
    title: '获得技术员权限',
    titleEn: 'Technician Permission Granted',
    requirements: ['收集10个线索', '校准色光仪', '分析红石频率'],
    requirementsEn: ['Collect 10 clues', 'Calibrate prism system', 'Analyze redstone frequency']
  },
  {
    targetLevel: 5,
    requiredClueCount: 15,
    command: 'MASTER_OVERRIDE',
    successMessage: '系统管理员权限已授予！您现在可以访问所有核心机密。',
    successMessageEn: 'Master administrator privileges granted! You now have access to all core classified information.',
    title: '获得工程师权限',
    titleEn: 'Engineer Permission Granted',
    requirements: ['收集15个线索', '解密最终加密', '理解时间循环核心'],
    requirementsEn: ['Collect 15 clues', 'Decode final encryption', 'Understand time loop core']
  }
]

export function getNextUpgrade(currentLevel: number, clueCount: number): PermissionUpgradeConfig | null {
  return UPGRADE_CONFIGS.find(config => 
    config.targetLevel === currentLevel + 1 && clueCount >= config.requiredClueCount
  ) || null
}

// 获取权限等级信息
export function getPermissionLevelInfo(level: number) {
  const levelInfo = Object.values(PERMISSION_LEVELS).find(l => l.level === level)
  return levelInfo || PERMISSION_LEVELS.GUEST
}

// 检查是否满足升级条件
export function canUpgrade(currentLevel: number, clueCount: number, collectedClues: string[] = []) {
  const nextUpgrade = getNextUpgrade(currentLevel, clueCount)
  if (!nextUpgrade) return false
  
  // 检查是否有所需的线索ID
  if (nextUpgrade.requiredClueIds) {
    return nextUpgrade.requiredClueIds.every(clueId => collectedClues.includes(clueId))
  }
  
  return true
}

// 权限徽章组件
export function PermissionBadge({ level, showDescription = false }: { 
  level?: number
  showDescription?: boolean 
}) {
  const { userLevel } = usePermission()
  const targetLevel = level || userLevel
  const levelInfo = getPermissionLevelInfo(targetLevel)
  
  return (
    <div className="flex items-center gap-2">
      <span className={`px-2 py-1 text-xs font-mono border rounded-sm ${levelInfo.color}`}>
        {levelInfo.name}
      </span>
      {showDescription && (
        <span className="text-xs text-ind-muted">
          {levelInfo.description}
        </span>
      )}
    </div>
  )
}

// 权限进度条
export function PermissionProgress() {
  const { userLevel, collectedClues, totalClues } = usePermission()
  const nextUpgrade = getNextUpgrade(userLevel, collectedClues.length)
  const progress = nextUpgrade 
    ? (collectedClues.length / nextUpgrade.requiredClueCount) * 100
    : 100
  
  return (
    <div className="permission-progress">
      <div className="flex justify-between items-center mb-2">
        <span className="text-xs font-mono text-ind-muted">权限进度</span>
        <span className="text-xs font-mono text-ind-gray">
          {collectedClues.length}/{totalClues} 线索
        </span>
      </div>
      <div className="h-2 bg-ind-dark rounded-full overflow-hidden">
        <motion.div 
          className="h-full bg-gradient-to-r from-ind-orange to-ind-red"
          style={{ width: `${Math.min(progress, 100)}%` }}
          initial={{ width: 0 }}
          animate={{ width: `${Math.min(progress, 100)}%` }}
          transition={{ duration: 0.5 }}
        />
      </div>
      {nextUpgrade && (
        <div className="mt-2 text-xs text-ind-muted">
          下级升级需要 {nextUpgrade.requiredClueCount} 个线索
        </div>
      )}
    </div>
  )
}

// 权限升级面板
export function PermissionUpgradePanel() {
  const { userLevel, collectedClues } = usePermission()
  const nextUpgrade = getNextUpgrade(userLevel, collectedClues.length)
  
  if (!nextUpgrade) {
    return (
      <div className="permission-upgrade-panel industrial-panel p-4 rounded-sm">
        <h3 className="font-display text-lg font-bold text-ind-orange mb-2">
          权限已达最高级别
        </h3>
        <p className="text-ind-muted text-sm">
          您已获得所有访问权限，恭喜！
        </p>
      </div>
    )
  }
  
  const canUpgradeNow = canUpgrade(userLevel, collectedClues.length, collectedClues)
  
  return (
    <div className="permission-upgrade-panel industrial-panel p-4 rounded-sm">
      <h3 className="font-display text-lg font-bold text-ind-orange mb-2">
        {nextUpgrade.title}
      </h3>
      <p className="text-ind-muted text-sm mb-3">
        {nextUpgrade.requirements.map(req => (
          <div key={req} className="flex items-center gap-2">
            <div className={`w-1.5 h-1.5 rounded-full ${canUpgradeNow ? 'bg-ind-green' : 'bg-ind-border'}`} />
            <span>{req}</span>
          </div>
        ))}
      </p>
      <div className="text-xs text-ind-muted">
        指令: <span className="font-mono text-ind-orange">{nextUpgrade.command}</span>
      </div>
    </div>
  )
}

// 导入motion
import { motion } from 'framer-motion'
