import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useAuth, AuthProvider } from './hooks/useAuth'
import { PermissionProvider } from './hooks/usePermission'
import MainSite from './pages/MainSite'
import PJSPPortal from './pages/PJSPPortal'
import AdminPanel from './pages/AdminPanel'
import AdminControlPanel from './pages/AdminControlPanel'
import WikiPage from './pages/WikiPage'
import AuthPage from './pages/AuthPage'
import WikiManagerPage from './pages/WikiManagerPage'
import PermissionManagerPage from './pages/PermissionManagerPage'

// 路由守卫组件：已登录或游客模式均可访问
function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, guestMode, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen bg-ind-dark flex items-center justify-center">
        <div className="flex items-center gap-3 text-ind-gray">
          <div className="w-6 h-6 border-2 border-ind-orange border-t-transparent rounded-full animate-spin"></div>
          <span className="font-mono">验证权限...</span>
        </div>
      </div>
    )
  }

  if (!isAuthenticated && !guestMode) {
    return <Navigate to="/auth" replace />
  }

  return <>{children}</>
}

// 公开路由组件（仅限未登录用户访问）
function PublicRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen bg-ind-dark flex items-center justify-center">
        <div className="flex items-center gap-3 text-ind-gray">
          <div className="w-6 h-6 border-2 border-ind-orange border-t-transparent rounded-full animate-spin"></div>
          <span className="font-mono">验证权限...</span>
        </div>
      </div>
    )
  }

  if (isAuthenticated) {
    return <Navigate to="/" replace />
  }

  return <>{children}</>
}

function App() {
  return (
    <BrowserRouter>
      <PermissionProvider>
        <AuthProvider>
          <Routes>
            {/* 公开路由 - 任何人都可以访问 */}
            <Route path="/" element={<MainSite />} />
            <Route path="/auth" element={
              <PublicRoute>
                <AuthPage />
              </PublicRoute>
            } />
            
            {/* 受保护的路由 - 需要登录 */}
            <Route path="/pjsp/*" element={
              <ProtectedRoute>
                <PJSPPortal />
              </ProtectedRoute>
            } />
            <Route path="/admin/*" element={
              <ProtectedRoute>
                <AdminPanel />
              </ProtectedRoute>
            } />
            <Route path="/admin-control" element={
              <ProtectedRoute>
                <AdminControlPanel />
              </ProtectedRoute>
            } />
            <Route path="/wiki-manager" element={
              <ProtectedRoute>
                <WikiManagerPage />
              </ProtectedRoute>
            } />
            <Route path="/permissions" element={
              <ProtectedRoute>
                <PermissionManagerPage />
              </ProtectedRoute>
            } />
            <Route path="/wiki/:pageId" element={
              <ProtectedRoute>
                <WikiPageWrapper />
              </ProtectedRoute>
            } />
            
            {/* 默认重定向 */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AuthProvider>
      </PermissionProvider>
    </BrowserRouter>
  )
}

// WikiPage包装器组件，将路由参数传递给WikiPage
function WikiPageWrapper() {
  const pageId = window.location.pathname.split('/').pop() || ''
  
  // 根据pageId映射到对应的页面信息
  const getPageInfo = (id: string) => {
    const pageMap: Record<string, any> = {
      'space-history': {
        pageUrl: '/wiki/space-history',
        title: '项目空间历史',
        subtitle: '联合航天局发展历程',
        classification: 'CLASSIFIED' as const,
        breadcrumbs: [{ label: '项目空间', href: '/pjsp' }, { label: '历史档案' }]
      },
      'technology': {
        pageUrl: '/wiki/technology',
        title: '技术档案',
        subtitle: '光谱仪核心技术与参数',
        classification: 'SECRET' as const,
        breadcrumbs: [{ label: '项目空间', href: '/pjsp' }, { label: '技术档案' }]
      },
      'personnel': {
        pageUrl: '/wiki/personnel',
        title: '人员档案',
        subtitle: '核心科研团队成员信息',
        classification: 'SECRET' as const,
        breadcrumbs: [{ label: '项目空间', href: '/pjsp' }, { label: '人员档案' }]
      },
      'experiments': {
        pageUrl: '/wiki/experiments',
        title: '实验记录',
        subtitle: '颜色频谱实验数据与结果',
        classification: 'TOP_SECRET' as const,
        breadcrumbs: [{ label: '项目空间', href: '/pjsp' }, { label: '实验记录' }]
      },
      'classified': {
        pageUrl: '/wiki/classified',
        title: '机密档案',
        subtitle: '项目SPACE真实目标档案',
        classification: 'TOP_SECRET' as const,
        breadcrumbs: [{ label: '项目空间', href: '/pjsp' }, { label: '机密档案' }]
      }
    }
    return pageMap[id] || {
      pageUrl: '/wiki/unknown',
      title: '未找到页面',
      subtitle: '请求的档案不存在',
      classification: 'PUBLIC' as const,
      breadcrumbs: [{ label: '项目空间', href: '/pjsp' }, { label: '错误页面' }]
    }
  }

  const pageInfo = getPageInfo(pageId)
  
  return (
    <WikiPage
      pageId={pageId}
      pageUrl={pageInfo.pageUrl}
      title={pageInfo.title}
      subtitle={pageInfo.subtitle}
      classification={pageInfo.classification}
      breadcrumbs={pageInfo.breadcrumbs}
    >
      <div className="industrial-panel p-8 rounded-sm">
        <h3 className="font-display text-xl font-bold text-ind-orange mb-4">
          {pageInfo.title}
        </h3>
        <p className="text-ind-gray mb-4">
          {pageInfo.subtitle}
        </p>
        <div className="space-y-4 text-sm text-ind-gray">
          {pageId === 'space-history' && (
            <>
              <p>联合航天局成立于1972年，最初的目标是探索太空边界。在过去的50年中，我们取得了重大突破。</p>
              <p>项目空间的核心使命是研究颜色频谱技术，该技术可以操控光的波长和频率，为太空探索提供了新的可能性。</p>
            </>
          )}
          {pageId === 'technology' && (
            <>
              <p>光谱仪系统是项目空间的核心技术之一。该系统能够分析和操控不同波长的光线。</p>
              <p className="text-ind-red font-bold">⚠️ 机密信息：第VII号文件包含关键技术参数。</p>
            </>
          )}
          {pageId === 'personnel' && (
            <>
              <p>项目空间的核心团队由顶尖科学家和工程师组成。</p>
              <p className="text-ind-orange">Dr. Chen负责光谱仪技术研究，其实验室位于地下三层，编号LAB-7421。</p>
            </>
          )}
          {pageId === 'experiments' && (
            <>
              <p>最新的颜色频谱实验已经取得了突破性进展。</p>
              <p className="text-ind-red font-bold">⚠️ 机密：实验结果存储在加密服务器上，需要特殊权限才能访问。</p>
            </>
          )}
          {pageId === 'classified' && (
            <>
              <p className="text-ind-red text-lg font-bold">⚠️ 最高机密 ⚠️</p>
              <p>项目SPACE的真实目标并非颜色频谱研究，而是<strong>时空穿越技术</strong>的研发。</p>
              <p>光谱仪实际上是时空门的原型机，能够打开通往平行宇宙的通道。</p>
              <p className="text-ind-orange">这一发现可能改变人类对宇宙的认知。</p>
            </>
          )}
          {!['space-history', 'technology', 'personnel', 'experiments', 'classified'].includes(pageId) && (
            <p>此页面正在建设中，请稍后再试。</p>
          )}
        </div>
      </div>
    </WikiPage>
  )
}

export default App
