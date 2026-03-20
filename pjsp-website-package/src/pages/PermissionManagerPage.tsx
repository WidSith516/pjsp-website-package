import { useAuth } from '../hooks/useAuth'
import PermissionManager from '../components/PermissionManager'
import { Shield, ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'

export default function PermissionManagerPage() {
  const { isAuthenticated, guestMode } = useAuth()

  if (!isAuthenticated && !guestMode) {
    return (
      <div className="min-h-screen bg-ind-dark flex items-center justify-center">
        <div className="text-center">
          <Shield className="w-16 h-16 mx-auto mb-4 text-ind-red opacity-50" />
          <h1 className="text-2xl font-bold text-ind-red mb-2">需要登录</h1>
          <p className="text-ind-gray mb-4">请先登录才能访问权限管理系统</p>
          <Link
            to="/auth"
            className="inline-flex items-center gap-2 px-4 py-2 bg-ind-orange text-ind-black rounded-sm hover:bg-ind-orange/80 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            返回登录
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-ind-dark">
      {/* 页面头部 */}
      <header className="bg-ind-mid border-b border-ind-border py-6 px-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Shield className="w-8 h-8 text-ind-orange" />
            <div>
              <h1 className="text-2xl font-bold text-ind-white">权限管理系统</h1>
              <p className="text-ind-gray text-sm">独立权限升级和状态管理界面</p>
            </div>
          </div>
          <Link
            to="/"
            className="flex items-center gap-2 px-4 py-2 bg-ind-dark border border-ind-border rounded-sm text-ind-gray hover:border-ind-orange hover:text-ind-orange transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            返回主站
          </Link>
        </div>
      </header>

      {/* 主要内容区域 */}
      <main className="p-6">
        <div className="max-w-6xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <PermissionManager />
          </motion.div>
        </div>
      </main>
    </div>
  )
}
