import { useState } from 'react'
import { motion } from 'framer-motion'
import { useAuth } from '../hooks/useAuth'
import { useNavigate } from 'react-router-dom'

interface LoginProps {
  onSwitchToRegister?: () => void
}

export default function Login({ onSwitchToRegister }: LoginProps) {
  const { login, enterGuestMode } = useAuth()
  const navigate = useNavigate()
  const [formData, setFormData] = useState({
    phone: '',
    password: ''
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      const result = await login(formData.phone, formData.password)
      
      if (result.success) {
        // 登录成功，跳转到主页
        navigate('/')
      } else {
        setError(result.error || '登录失败')
      }
    } catch (error) {
      setError('登录过程中发生错误')
    } finally {
      setLoading(false)
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
    // 清除错误信息
    if (error) setError('')
  }

  return (
    <div className="min-h-screen bg-ind-dark flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md"
      >
        <div className="industrial-panel p-8 rounded-sm border border-ind-border">
          {/* 标题 */}
          <div className="text-center mb-8">
            <h1 className="font-display text-2xl font-bold text-ind-orange mb-2">
              联合航天局
            </h1>
            <h2 className="text-lg text-ind-gray mb-1">
              CSA ACCESS PORTAL
            </h2>
            <div className="text-xs text-ind-muted">
              权限验证 - 身份确认
            </div>
          </div>

          {/* 错误信息 */}
          {error && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="bg-red-900/20 border border-red-500/30 rounded-sm p-3 mb-4"
            >
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                <span className="text-red-400 text-sm">{error}</span>
              </div>
            </motion.div>
          )}

          {/* 登录表单 */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-mono text-ind-gray mb-2">
                手机号码
              </label>
              <input
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                placeholder="请输入手机号"
                className="w-full px-3 py-2 bg-ind-dark border border-ind-border rounded-sm text-ind-gray placeholder-ind-muted focus:border-ind-orange focus:outline-none transition-colors"
                required
                disabled={loading}
              />
            </div>

            <div>
              <label className="block text-sm font-mono text-ind-gray mb-2">
                密码
              </label>
              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="请输入密码"
                className="w-full px-3 py-2 bg-ind-dark border border-ind-border rounded-sm text-ind-gray placeholder-ind-muted focus:border-ind-orange focus:outline-none transition-colors"
                required
                disabled={loading}
              />
            </div>

            <motion.button
              type="submit"
              disabled={loading || !formData.phone || !formData.password}
              className="w-full py-3 bg-ind-orange hover:bg-ind-orange/80 disabled:bg-ind-border disabled:cursor-not-allowed text-ind-dark font-mono font-bold rounded-sm transition-colors"
              whileHover={{ scale: loading ? 1 : 1.02 }}
              whileTap={{ scale: loading ? 1 : 0.98 }}
            >
              {loading ? (
                <div className="flex items-center justify-center gap-2">
                  <div className="w-4 h-4 border-2 border-ind-dark border-t-transparent rounded-full animate-spin"></div>
                  <span>验证中...</span>
                </div>
              ) : (
                'ACCESS GRANT'
              )}
            </motion.button>

            <button
              type="button"
              onClick={() => {
                enterGuestMode()
                navigate('/pjsp')
              }}
              className="w-full py-2.5 mt-2 border border-ind-border text-ind-gray hover:bg-ind-mid hover:border-ind-muted rounded-sm transition-colors text-sm font-mono"
            >
              以游客身份进入内部系统
            </button>
          </form>

          {/* 切换到注册 */}
          <div className="mt-6 text-center">
            <span className="text-ind-muted text-sm">没有账户？</span>
            <button
              type="button"
              onClick={onSwitchToRegister}
              className="ml-2 text-ind-orange hover:text-ind-orange/80 transition-colors text-sm font-mono"
              disabled={loading}
            >
              申请访问权限
            </button>
          </div>

          {/* 底部信息 */}
          <div className="mt-8 pt-4 border-t border-ind-border text-center">
            <div className="text-xs text-ind-muted">
              联合航天局安全系统 v3.7.2
            </div>
            <div className="text-xs text-ind-muted mt-1">
              所有访问都将被记录和监控
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  )
}
