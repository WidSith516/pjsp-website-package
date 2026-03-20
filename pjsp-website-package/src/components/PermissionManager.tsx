import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useAuth } from '../hooks/useAuth'
import { usePermission } from '../hooks/usePermission'
import { supabase } from '../lib/supabase'
import { 
  Shield, Lock, Unlock, User, Crown, Star, 
  CheckCircle, AlertCircle, TrendingUp, Zap,
  Database, Settings, Users, Award
} from 'lucide-react'

interface UserPermissionData {
  id: string
  session_id: string
  old_level: number
  new_level: number
  upgrade_reason: string
  upgrade_method: string
  created_at: string
  metadata: any
}

export default function PermissionManager() {
  const { user, isAuthenticated, guestMode } = useAuth()
  const { userLevel, refreshPermission, upgradePermission, sessionId } = usePermission()
  const [loading, setLoading] = useState(false)
  const [upgradeHistory, setUpgradeHistory] = useState<UserPermissionData[]>([])
  const [showUpgradeForm, setShowUpgradeForm] = useState(false)
  const [adminCode, setAdminCode] = useState('')

  useEffect(() => {
    if (isAuthenticated || guestMode) {
      loadUpgradeHistory()
    }
  }, [isAuthenticated, guestMode])

  const loadUpgradeHistory = async () => {
    try {
      const { data, error } = await supabase
        .from('permission_upgrade_logs')
        .select('*')
        .eq('session_id', user?.session_id || '')
        .order('created_at', { ascending: false })

      if (error) throw error
      if (data) setUpgradeHistory(data)
    } catch (error) {
      console.error('Error loading upgrade history:', error)
    }
  }

  const handleDirectUpgrade = async (targetLevel: number, reason: string) => {
    console.log('🚀 开始权限升级:', { targetLevel, reason, user: user?.id, sessionId })
    
    if (!user) {
      console.log('❌ 用户未登录，无法升级权限')
      alert('请先登录')
      return
    }

    setLoading(true)
    try {
      console.log('📝 步骤1: 记录权限升级日志...')
      
      // 记录权限升级日志
      const { error: logError } = await supabase
        .from('permission_upgrade_logs')
        .insert({
          session_id: user.session_id,
          old_level: userLevel,
          new_level: targetLevel,
          upgrade_method: 'direct_admin_grant',
          upgrade_reason: reason,
          metadata: {
            admin_granted: true,
            timestamp: new Date().toISOString(),
            upgrade_source: 'PermissionManager'
          }
        })

      if (logError) {
        console.error('❌ 日志记录失败:', logError)
        throw new Error(`日志记录失败: ${logError.message}`)
      }
      
      console.log('✅ 日志记录成功')

      console.log('🔄 步骤2: 同步权限到user_permission_levels表...')
      
      // 统一使用user_permission_levels表作为权限源
      const { data: existingLevel, error: selectError } = await supabase
        .from('user_permission_levels')
        .select('id, level')
        .eq('user_id', sessionId)
        .single()

      if (selectError && selectError.code !== 'PGRST116') {
        console.error('❌ 查询权限记录失败:', selectError)
        throw new Error(`查询权限失败: ${selectError.message}`)
      }

      let updateResult
      if (existingLevel) {
        console.log('📊 找到现有权限记录，更新中...', existingLevel)
        const { error: levelUpdateError } = await supabase
          .from('user_permission_levels')
          .update({ 
            level: targetLevel, 
            granted_at: new Date().toISOString(),
            description: reason
          })
          .eq('id', existingLevel.id)
          
        updateResult = levelUpdateError
        console.log('✅ 权限记录更新成功')
      } else {
        console.log('🆕 创建新的权限记录...')
        const { error: insertError } = await supabase
          .from('user_permission_levels')
          .insert({
            user_id: sessionId,
            level: targetLevel,
            granted_at: new Date().toISOString(),
            description: reason
          })
          
        updateResult = insertError
        console.log('✅ 新权限记录创建成功')
      }
        
      if (updateResult) {
        console.error('❌ 权限更新失败:', updateResult)
        throw new Error(`权限更新失败: ${updateResult.message}`)
      }

      console.log('🔄 步骤3: 刷新权限状态...')
      
      // 多次刷新确保状态更新
      await refreshPermission()
      
      // 等待一小段时间确保状态同步
      await new Promise(resolve => setTimeout(resolve, 500))
      await refreshPermission()
      
      // 重新加载升级历史
      console.log('📊 步骤4: 重新加载升级历史...')
      await loadUpgradeHistory()
      
      console.log('🎉 权限升级完成！')
      console.log(`📈 权限等级: ${userLevel} → ${targetLevel}`)
      
      // 验证升级是否成功
      setTimeout(async () => {
        try {
          const { data: verifyData } = await supabase
            .from('user_permission_levels')
            .select('level')
            .eq('user_id', sessionId)
            .single()
            
          if (verifyData?.level >= targetLevel) {
            alert(`🎉 权限升级成功！当前等级: ${verifyData.level}`)
          } else {
            alert(`⚠️ 权限升级可能未完全生效，请刷新页面重试`)
          }
        } catch (err) {
          console.warn('验证升级状态时出错:', err)
        }
      }, 1000)
      
    } catch (error) {
      console.error('💥 权限升级失败:', error)
      alert(`权限升级失败: ${error.message || '未知错误'}`)
    } finally {
      setLoading(false)
    }
  }

  const handleSpecialUpgrade = async (targetLevel: number, code: string) => {
    console.log('🔐 管理员代码升级:', { targetLevel, code })
    
    if (!code || code.trim() === '') {
      alert('请输入管理员代码')
      return
    }

    // 验证管理员代码
    const validCodes = {
      'ADMIN2024': 4,
      'MASTER2024': 5,
      'CREATOR2024': 4,
      'WIKI2024': 4,
      'TESTADMIN': 4,
      'WIKIMANAGER': 4
    }

    const codeUpper = code.toUpperCase().trim()
    const expectedLevel = validCodes[codeUpper as keyof typeof validCodes]
    
    console.log('🔍 代码验证:', { 
      input: code, 
      normalized: codeUpper, 
      expectedLevel, 
      targetLevel 
    })

    if (expectedLevel === targetLevel) {
      console.log('✅ 管理员代码验证成功')
      await handleDirectUpgrade(targetLevel, `使用管理员代码: ${codeUpper}`)
      setAdminCode('')
      setShowUpgradeForm(false)
    } else {
      console.log('❌ 管理员代码无效')
      
      // 显示详细的错误信息
      const availableCodes = Object.entries(validCodes)
        .map(([code, level]) => `${code} → 等级${level}`)
        .join('\n')
        
      alert(`❌ 无效的管理员代码\n\n可用的管理员代码：\n${availableCodes}`)
    }
  }

  const getLevelInfo = (level: number) => {
    const levels = {
      1: { name: '访客', icon: User, color: 'text-ind-gray', description: '基础访问权限' },
      2: { name: '实习生', icon: TrendingUp, color: 'text-ind-blue', description: '初步研究权限' },
      3: { name: '探险员', icon: Star, color: 'text-ind-green', description: '深度探索权限' },
      4: { name: '技术员', icon: Zap, color: 'text-ind-orange', description: '技术操作权限' },
      5: { name: '工程师', icon: Crown, color: 'text-ind-red', description: '最高管理权限' }
    }
    return levels[level as keyof typeof levels] || levels[1]
  }

  const getUpgradeButtons = () => {
    const buttons = []
    
    if (userLevel < 4) {
      buttons.push(
        <button
          key="quick-upgrade"
          onClick={() => handleDirectUpgrade(4, '快速升级到技术员权限')}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2 bg-ind-orange text-ind-black rounded-sm hover:bg-ind-orange/80 transition-colors disabled:opacity-50"
        >
          <Zap className="w-4 h-4" />
          <span>快速升级到技术员</span>
        </button>
      )
    }
    
    buttons.push(
      <button
        key="admin-upgrade"
        onClick={() => setShowUpgradeForm(true)}
        className="flex items-center gap-2 px-4 py-2 bg-ind-red text-ind-white rounded-sm hover:bg-ind-red/80 transition-colors"
      >
        <Crown className="w-4 h-4" />
        <span>管理员代码升级</span>
      </button>
    )
    
    return buttons
  }

  if (!isAuthenticated && !guestMode) {
    return (
      <div className="p-6 text-center">
        <AlertCircle className="w-12 h-12 mx-auto mb-4 text-ind-red opacity-50" />
        <p className="text-ind-gray">需要登录才能管理权限</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* 当前权限状态 */}
      <div className="bg-ind-dark border border-ind-border rounded-sm p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-ind-orange flex items-center gap-2">
            <Shield className="w-5 h-5" />
            权限管理
          </h2>
          {userLevel >= 4 && (
            <div className="flex items-center gap-2 px-3 py-1 bg-ind-green/20 border border-ind-green rounded-sm">
              <Crown className="w-4 h-4 text-ind-green" />
              <span className="text-sm text-ind-green font-mono">管理员权限</span>
            </div>
          )}
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {/* 当前权限信息 */}
          <div>
            <h3 className="font-bold text-ind-white mb-3">当前权限</h3>
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-sm bg-ind-mid`}>
                  {(() => {
                    const levelInfo = getLevelInfo(userLevel)
                    const IconComponent = levelInfo.icon
                    return <IconComponent className={`w-5 h-5 ${levelInfo.color}`} />
                  })()}
                </div>
                <div>
                  <div className={`font-bold ${getLevelInfo(userLevel).color}`}>
                    等级 {userLevel} - {getLevelInfo(userLevel).name}
                  </div>
                  <div className="text-sm text-ind-muted">
                    {getLevelInfo(userLevel).description}
                  </div>
                </div>
              </div>
              
              {/* 权限状态指示器 */}
              <div className="mt-4 p-3 bg-ind-dark border border-ind-border rounded-sm">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-ind-white">权限状态</span>
                  <div className="flex items-center gap-2">
                    {userLevel >= 4 ? (
                      <div className="flex items-center gap-1 px-2 py-1 bg-ind-green/20 border border-ind-green rounded-sm">
                        <CheckCircle className="w-3 h-3 text-ind-green" />
                        <span className="text-xs text-ind-green">可访问Wiki管理</span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1 px-2 py-1 bg-ind-red/20 border border-ind-red rounded-sm">
                        <Lock className="w-3 h-3 text-ind-red" />
                        <span className="text-xs text-ind-red">需升级至等级4</span>
                      </div>
                    )}
                  </div>
                </div>
                
                {/* 权限进度条 */}
                <div className="w-full bg-ind-black rounded-full h-2">
                  <div 
                    className={`h-2 rounded-full transition-all duration-500 ${
                      userLevel >= 4 ? 'bg-ind-green' : 
                      userLevel >= 3 ? 'bg-ind-orange' : 
                      userLevel >= 2 ? 'bg-ind-blue' : 'bg-ind-gray'
                    }`}
                    style={{ width: `${(userLevel / 5) * 100}%` }}
                  />
                </div>
                <div className="text-xs text-ind-muted mt-1">
                  {userLevel < 4 ? `距离Wiki管理权限还需 ${4 - userLevel} 个等级` : '已获得完整权限'}
                </div>
              </div>
            </div>
          </div>

          {/* 权限操作 */}
          <div>
            <h3 className="font-bold text-ind-white mb-3">权限操作</h3>
            <div className="space-y-2">
              {/* 快速升级按钮 */}
              {userLevel < 4 && (
                <button
                  onClick={() => handleDirectUpgrade(4, '快速升级到技术员权限')}
                  disabled={loading}
                  className="flex items-center gap-2 px-4 py-2 bg-ind-orange text-ind-black rounded-sm hover:bg-ind-orange/80 transition-colors disabled:opacity-50"
                >
                  <Zap className="w-4 h-4" />
                  <span>快速升级到技术员</span>
                </button>
              )}
              
              {/* 管理员代码升级按钮 */}
              <button
                onClick={() => setShowUpgradeForm(true)}
                className="flex items-center gap-2 px-4 py-2 bg-ind-red text-ind-white rounded-sm hover:bg-ind-red/80 transition-colors"
              >
                <Crown className="w-4 h-4" />
                <span>管理员代码升级</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Wiki管理入口 */}
      {userLevel >= 4 && (
        <div className="bg-ind-mid border border-ind-border rounded-sm p-6">
          <h3 className="font-bold text-ind-white mb-3 flex items-center gap-2">
            <Settings className="w-5 h-5 text-ind-orange" />
            管理功能
          </h3>
          <div className="grid md:grid-cols-3 gap-4">
            <a
              href="/wiki-manager"
              className="flex items-center gap-3 p-4 bg-ind-dark border border-ind-border rounded-sm hover:border-ind-orange transition-colors"
            >
              <Database className="w-6 h-6 text-ind-blue" />
              <div>
                <div className="font-bold text-ind-white">Wiki管理</div>
                <div className="text-sm text-ind-muted">编辑和维护Wiki页面</div>
              </div>
            </a>
            <a
              href="/admin-control"
              className="flex items-center gap-3 p-4 bg-ind-dark border border-ind-border rounded-sm hover:border-ind-orange transition-colors"
            >
              <Settings className="w-6 h-6 text-ind-green" />
              <div>
                <div className="font-bold text-ind-white">内容管理</div>
                <div className="text-sm text-ind-muted">管理动态内容和线索</div>
              </div>
            </a>
            <a
              href="/admin"
              className="flex items-center gap-3 p-4 bg-ind-dark border border-ind-border rounded-sm hover:border-ind-orange transition-colors"
            >
              <Users className="w-6 h-6 text-ind-purple" />
              <div>
                <div className="font-bold text-ind-white">系统管理</div>
                <div className="text-sm text-ind-muted">系统设置和用户管理</div>
              </div>
            </a>
          </div>
        </div>
      )}

      {/* 权限升级历史 */}
      {upgradeHistory.length > 0 && (
        <div className="bg-ind-dark border border-ind-border rounded-sm p-6">
          <h3 className="font-bold text-ind-white mb-3 flex items-center gap-2">
            <Award className="w-5 h-5 text-ind-orange" />
            升级历史
          </h3>
          <div className="space-y-2">
            {upgradeHistory.slice(0, 5).map((upgrade, index) => (
              <div key={index} className="flex items-center justify-between p-3 bg-ind-mid rounded-sm">
                <div className="flex items-center gap-3">
                  <TrendingUp className="w-4 h-4 text-ind-green" />
                  <span className="text-ind-white">
                    {upgrade.old_level} → {upgrade.new_level}
                  </span>
                  <span className="text-sm text-ind-muted">
                    {upgrade.upgrade_reason}
                  </span>
                </div>
                <div className="text-xs text-ind-muted">
                  {new Date(upgrade.created_at).toLocaleDateString('zh-CN')}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 管理员代码升级模态框 */}
      {showUpgradeForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-ind-dark border border-ind-border rounded-sm p-6 w-full max-w-md"
          >
            <h3 className="text-lg font-bold text-ind-orange mb-4 flex items-center gap-2">
              <Crown className="w-5 h-5" />
              管理员代码升级
            </h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm text-ind-gray mb-2">
                  当前权限: <span className="text-ind-orange font-bold">等级 {userLevel} - {getLevelInfo(userLevel).name}</span>
                </label>
                <label className="block text-sm text-ind-gray mb-2">管理员代码</label>
                <input
                  type="text"
                  value={adminCode}
                  onChange={(e) => setAdminCode(e.target.value)}
                  onKeyPress={(e) => {
                    if (e.key === 'Enter' && !loading && adminCode.trim()) {
                      handleSpecialUpgrade(4, adminCode)
                    }
                  }}
                  className="w-full p-3 bg-ind-black border border-ind-border rounded-sm text-ind-white text-center font-mono"
                  placeholder="输入管理员代码"
                  disabled={loading}
                />
              </div>
              
              <div className="text-xs text-ind-muted bg-ind-black p-3 rounded-sm border border-ind-border">
                <div className="font-bold text-ind-white mb-2">可用的管理员代码：</div>
                <div className="space-y-1">
                  <div className="flex justify-between">
                    <span>ADMIN2024</span>
                    <span className="text-ind-orange">→ 等级4</span>
                  </div>
                  <div className="flex justify-between">
                    <span>MASTER2024</span>
                    <span className="text-ind-red">→ 等级5</span>
                  </div>
                  <div className="flex justify-between">
                    <span>CREATOR2024</span>
                    <span className="text-ind-orange">→ 等级4</span>
                  </div>
                  <div className="flex justify-between">
                    <span>WIKI2024</span>
                    <span className="text-ind-orange">→ 等级4</span>
                  </div>
                  <div className="flex justify-between">
                    <span>TESTADMIN</span>
                    <span className="text-ind-orange">→ 等级4</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex gap-2 mt-6">
              <button
                onClick={() => handleSpecialUpgrade(4, adminCode)}
                disabled={!adminCode.trim() || loading}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-ind-green text-ind-black rounded-sm hover:bg-ind-green/80 transition-colors disabled:opacity-50 font-bold"
              >
                {loading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-ind-black"></div>
                    <span>升级中...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle className="w-4 h-4" />
                    <span>确认升级</span>
                  </>
                )}
              </button>
              <button
                onClick={() => {
                  setShowUpgradeForm(false)
                  setAdminCode('')
                }}
                disabled={loading}
                className="flex items-center gap-2 px-4 py-3 bg-ind-red text-ind-white rounded-sm hover:bg-ind-red/80 transition-colors disabled:opacity-50"
              >
                <AlertCircle className="w-4 h-4" />
                <span>取消</span>
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  )
}
