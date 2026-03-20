import { useState } from 'react'
import { motion } from 'framer-motion'
import { useAuth } from '../hooks/useAuth'
import { useNavigate } from 'react-router-dom'

interface RegisterProps {
  onSwitchToLogin?: () => void
}

export default function Register({ onSwitchToLogin }: RegisterProps) {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [formData, setFormData] = useState({
    phone: '',
    password: '',
    confirmPassword: '',
    displayName: ''
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  const validateForm = () => {
    // 手机号验证
    const phoneRegex = /^1[3-9]\d{9}$/
    if (!phoneRegex.test(formData.phone)) {
      setError('请输入有效的手机号')
      return false
    }

    // 密码验证
    if (formData.password.length < 6) {
      setError('密码长度至少为6位')
      return false
    }

    // 密码确认
    if (formData.password !== formData.confirmPassword) {
      setError('两次输入的密码不一致')
      return false
    }

    // 显示名称验证
    if (formData.displayName && formData.displayName.length < 2) {
      setError('显示名称至少2个字符')
      return false
    }

    return true
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    setSuccess(false)

    if (!validateForm()) {
      setLoading(false)
      return
    }

    try {
      const result = await register(
        formData.phone, 
        formData.password, 
        formData.displayName || undefined
      )
      
      if (result.success) {
        setSuccess(true)
        // 延迟跳转，让用户看到成功信息
        setTimeout(() => {
          navigate('/')
        }, 2000)
      } else {
        setError(result.error || '注册失败')
      }
    } catch (error) {
      setError('注册过程中发生错误')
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

  if (success) {
    return (
      <div className="min-h-screen bg-ind-dark flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-md"
        >
          <div className="industrial-panel p-8 rounded-sm border border-green-500/30 bg-green-900/10">
            <div className="text-center">
              <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <h2 className="font-display text-xl font-bold text-green-400 mb-2">
                访问权限已授予
              </h2>
              <p className="text-ind-gray text-sm mb-4">
                您的账户已成功创建，正在跳转到主站...
              </p>
              <div className="w-4 h-4 border-2 border-green-400 border-t-transparent rounded-full animate-spin mx-auto"></div>
            </div>
          </div>
        </motion.div>
      </div>
    )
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
              CSA REGISTRATION PORTAL
            </h2>
            <div className="text-xs text-ind-muted">
              新用户注册 - 权限申请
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

          {/* 注册表单 */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-mono text-ind-gray mb-2">
                手机号码 *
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
                显示名称
              </label>
              <input
                type="text"
                name="displayName"
                value={formData.displayName}
                onChange={handleChange}
                placeholder="可选，留空将自动生成"
                className="w-full px-3 py-2 bg-ind-dark border border-ind-border rounded-sm text-ind-gray placeholder-ind-muted focus:border-ind-orange focus:outline-none transition-colors"
                disabled={loading}
              />
            </div>

            <div>
              <label className="block text-sm font-mono text-ind-gray mb-2">
                密码 *
              </label>
              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="请输入密码（至少6位）"
                className="w-full px-3 py-2 bg-ind-dark border border-ind-border rounded-sm text-ind-gray placeholder-ind-muted focus:border-ind-orange focus:outline-none transition-colors"
                required
                disabled={loading}
              />
            </div>

            <div>
              <label className="block text-sm font-mono text-ind-gray mb-2">
                确认密码 *
              </label>
              <input
                type="password"
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                placeholder="请再次输入密码"
                className="w-full px-3 py-2 bg-ind-dark border border-ind-border rounded-sm text-ind-gray placeholder-ind-muted focus:border-ind-orange focus:outline-none transition-colors"
                required
                disabled={loading}
              />
            </div>

            <motion.button
              type="submit"
              disabled={loading || !formData.phone || !formData.password || !formData.confirmPassword}
              className="w-full py-3 bg-ind-orange hover:bg-ind-orange/80 disabled:bg-ind-border disabled:cursor-not-allowed text-ind-dark font-mono font-bold rounded-sm transition-colors"
              whileHover={{ scale: loading ? 1 : 1.02 }}
              whileTap={{ scale: loading ? 1 : 0.98 }}
            >
              {loading ? (
                <div className="flex items-center justify-center gap-2">
                  <div className="w-4 h-4 border-2 border-ind-dark border-t-transparent rounded-full animate-spin"></div>
                  <span>申请中...</span>
                </div>
              ) : (
                'REQUEST ACCESS'
              )}
            </motion.button>
          </form>

          {/* 切换到登录 */}
          <div className="mt-6 text-center">
            <span className="text-ind-muted text-sm">已有账户？</span>
            <button
              type="button"
              onClick={onSwitchToLogin}
              className="ml-2 text-ind-orange hover:text-ind-orange/80 transition-colors text-sm font-mono"
              disabled={loading}
            >
              登录访问
            </button>
          </div>

          {/* 底部信息 */}
          <div className="mt-8 pt-4 border-t border-ind-border text-center">
            <div className="text-xs text-ind-muted">
              注册即表示您同意遵守联合航天局安全协议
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
