import { useState } from 'react'
import { motion } from 'framer-motion'
import { useAuth } from '../hooks/useAuth'
import { useNavigate } from 'react-router-dom'
import { LogIn, LogOut, User, Settings } from 'lucide-react'

export default function AuthButton() {
  const { user, isAuthenticated, guestMode, logout, enterGuestMode } = useAuth()
  const navigate = useNavigate()
  const [showDropdown, setShowDropdown] = useState(false)

  const handleLogin = () => {
    navigate('/auth')
  }

  const handleGuestEntry = () => {
    enterGuestMode()
    navigate('/pjsp')
  }

  const handleLogout = () => {
    logout()
    navigate('/')
    setShowDropdown(false)
  }

  const handleUserProfile = () => {
    navigate('/user-profile')
    setShowDropdown(false)
  }

  if (!isAuthenticated && !guestMode) {
    return (
      <div className="flex items-center gap-2">
        <motion.button
          type="button"
          onClick={handleGuestEntry}
          className="flex items-center gap-2 px-3 py-2 border border-ind-border text-ind-gray hover:border-ind-muted hover:text-ind-white font-mono text-sm rounded-sm transition-colors"
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
        >
          <span>游客模式</span>
        </motion.button>
        <motion.button
          onClick={handleLogin}
          className="flex items-center gap-2 px-4 py-2 bg-ind-orange hover:bg-ind-orange/80 text-ind-dark font-mono font-bold rounded-sm transition-colors"
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
        >
          <LogIn className="w-4 h-4" />
          <span>登录</span>
        </motion.button>
      </div>
    )
  }

  if (guestMode) {
    return (
      <div className="relative">
        <motion.button
          onClick={() => setShowDropdown(!showDropdown)}
          className="flex items-center gap-2 px-4 py-2 bg-ind-dark border border-ind-border hover:border-ind-orange text-ind-gray hover:text-ind-white font-mono rounded-sm transition-colors"
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
        >
          <User className="w-4 h-4" />
          <span>游客</span>
        </motion.button>
        {showDropdown && (
          <>
            <div className="fixed inset-0 z-10" onClick={() => setShowDropdown(false)} />
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="absolute right-0 top-full mt-2 w-48 bg-ind-dark border border-ind-border rounded-sm shadow-lg z-20"
            >
              <div className="p-3 border-b border-ind-border">
                <div className="text-sm font-mono text-ind-muted">以游客身份浏览</div>
              </div>
              <div className="p-1">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-400 hover:text-red-300 hover:bg-red-900/20 rounded-sm transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  <span>退出游客模式</span>
                </button>
              </div>
            </motion.div>
          </>
        )}
      </div>
    )
  }

  return (
    <div className="relative">
      <motion.button
        onClick={() => setShowDropdown(!showDropdown)}
        className="flex items-center gap-2 px-4 py-2 bg-ind-dark border border-ind-border hover:border-ind-orange text-ind-gray hover:text-ind-white font-mono rounded-sm transition-colors"
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
      >
        <User className="w-4 h-4" />
        <span>{user?.display_name || '用户'}</span>
        <div className={`w-2 h-2 rounded-full transition-colors ${
          user?.user_level >= 4 ? 'bg-ind-red' : 
          user?.user_level >= 3 ? 'bg-ind-orange' : 
          user?.user_level >= 2 ? 'bg-ind-blue' : 'bg-ind-gray'
        }`} />
      </motion.button>

      {showDropdown && (
        <>
          {/* 背景遮罩 */}
          <div 
            className="fixed inset-0 z-10" 
            onClick={() => setShowDropdown(false)}
          />
          
          {/* 下拉菜单 */}
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="absolute right-0 top-full mt-2 w-48 bg-ind-dark border border-ind-border rounded-sm shadow-lg z-20"
          >
            <div className="p-3 border-b border-ind-border">
              <div className="text-sm font-mono text-ind-gray">权限等级</div>
              <div className="flex items-center gap-2 mt-1">
                <div className={`w-2 h-2 rounded-full ${
                  user?.user_level >= 4 ? 'bg-ind-red' : 
                  user?.user_level >= 3 ? 'bg-ind-orange' : 
                  user?.user_level >= 2 ? 'bg-ind-blue' : 'bg-ind-gray'
                }`} />
                <span className="text-sm text-ind-white">
                  {user?.user_level === 1 ? '访客' :
                   user?.user_level === 2 ? '实习生' :
                   user?.user_level === 3 ? '探险员' :
                   user?.user_level === 4 ? '技术员' : '工程师'}
                </span>
              </div>
              <div className="text-xs text-ind-muted mt-1">
                {user?.phone}
              </div>
            </div>
            
            <div className="p-1">
              <button
                onClick={handleUserProfile}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-ind-gray hover:text-ind-white hover:bg-ind-border rounded-sm transition-colors"
              >
                <Settings className="w-4 h-4" />
                <span>用户设置</span>
              </button>
              
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-400 hover:text-red-300 hover:bg-red-900/20 rounded-sm transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span>退出登录</span>
              </button>
            </div>
          </motion.div>
        </>
      )}
    </div>
  )
}
