import { useState, useEffect, createContext, useContext, ReactNode } from 'react'
import { api } from '../lib/api'

interface User {
  id: string
  phone: string
  user_level: number
  display_name?: string
  email?: string
  session_id?: string
  is_active: boolean
  created_at: string
  last_login_at?: string
}

interface AuthContextType {
  user: User | null
  isAuthenticated: boolean
  guestMode: boolean
  enterGuestMode: () => void
  login: (phone: string, password: string) => Promise<{ success: boolean; error?: string }>
  register: (phone: string, password: string, displayName?: string) => Promise<{ success: boolean; error?: string }>
  logout: () => void
  loading: boolean
  refreshUser: () => Promise<void>
  validateSession: () => Promise<boolean>
  getCurrentUserLevel: () => number
}

const AuthContext = createContext<AuthContextType | null>(null)

const GUEST_STORAGE_KEY = 'pjsp_guest'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [guestMode, setGuestMode] = useState(false)
  const [loading, setLoading] = useState(true)

  // 从localStorage加载用户数据或游客标志
  useEffect(() => {
    loadUserFromStorage()
  }, [])

  const loadUserFromStorage = async () => {
    try {
      const savedUser = localStorage.getItem('pjsp_user')
      if (savedUser) {
        const userData = JSON.parse(savedUser) as User
        try {
          const fresh = await api.get<User>(`/auth/users/${userData.id}`)
          setUser(fresh)
          setGuestMode(false)
          localStorage.removeItem(GUEST_STORAGE_KEY)
        } catch {
          localStorage.removeItem('pjsp_user')
          setUser(null)
          const wasGuest = localStorage.getItem(GUEST_STORAGE_KEY)
          setGuestMode(!!wasGuest)
        }
      } else {
        const wasGuest = localStorage.getItem(GUEST_STORAGE_KEY)
        setGuestMode(!!wasGuest)
      }
    } catch (error) {
      console.error('加载用户数据失败:', error)
      localStorage.removeItem('pjsp_user')
      const wasGuest = localStorage.getItem(GUEST_STORAGE_KEY)
      setGuestMode(!!wasGuest)
    } finally {
      setLoading(false)
    }
  }

  const enterGuestMode = () => {
    setUser(null)
    setGuestMode(true)
    localStorage.removeItem('pjsp_user')
    localStorage.setItem(GUEST_STORAGE_KEY, '1')
    window.dispatchEvent(new CustomEvent('userLoggedOut'))
  }

  const refreshUser = async () => {
    if (!user) return
    
    try {
      const fresh = await api.get<User>(`/auth/users/${user.id}`)
      setUser(fresh)
      localStorage.setItem('pjsp_user', JSON.stringify(fresh))
    } catch (error) {
      console.error('刷新用户数据失败:', error)
      logout()
    }
  }

  const login = async (phone: string, password: string): Promise<{ success: boolean; error?: string }> => {
    try {
      // 验证手机号格式
      const phoneRegex = /^1[3-9]\d{9}$/
      if (!phoneRegex.test(phone)) {
        return { success: false, error: '请输入有效的手机号' }
      }

      // 验证密码格式
      if (password.length < 6) {
        return { success: false, error: '密码长度至少为6位' }
      }

      const loggedIn = await api.post<User>('/auth/login', { phone, password })

      setUser(loggedIn)
      localStorage.setItem('pjsp_user', JSON.stringify(loggedIn))
      
      // 登录成功后，触发用户状态变化事件
      window.dispatchEvent(new CustomEvent('userAuthenticated', { 
        detail: { user: loggedIn } 
      }))
      
      return { success: true }
    } catch (error) {
      console.error('登录错误:', error)
      return { success: false, error: '登录过程中发生错误' }
    }
  }

  const register = async (phone: string, password: string, displayName?: string): Promise<{ success: boolean; error?: string }> => {
    try {
      // 验证手机号格式
      const phoneRegex = /^1[3-9]\d{9}$/
      if (!phoneRegex.test(phone)) {
        return { success: false, error: '请输入有效的手机号' }
      }

      // 验证密码格式
      if (password.length < 6) {
        return { success: false, error: '密码长度至少为6位' }
      }

      // 验证显示名称
      if (displayName && displayName.length < 2) {
        return { success: false, error: '显示名称至少2个字符' }
      }

      const newUser = await api.post<User>('/auth/register', {
        phone,
        password,
        display_name: displayName || `用户${phone.slice(-4)}`,
      })

      setUser(newUser)
      localStorage.setItem('pjsp_user', JSON.stringify(newUser))
      window.dispatchEvent(new CustomEvent('userAuthenticated', { detail: { user: newUser } }))
      return { success: true }
    } catch (error) {
      console.error('注册错误:', error)
      const message = error instanceof Error ? error.message : '注册失败，请重试'
      return { success: false, error: message }
    }
  }

  const logout = () => {
    setUser(null)
    setGuestMode(false)
    localStorage.removeItem('pjsp_user')
    localStorage.removeItem(GUEST_STORAGE_KEY)
    sessionStorage.removeItem('pjsp_session')
    window.dispatchEvent(new CustomEvent('userLoggedOut'))
  }

  const validateSession = async (): Promise<boolean> => {
    if (!user) return false
    
    try {
      const fresh = await api.get<User>(`/auth/users/${user.id}`)

      if (!fresh.is_active) {
        console.warn('用户账户已被禁用')
        logout()
        return false
      }

      setUser(fresh)
      localStorage.setItem('pjsp_user', JSON.stringify(fresh))
      return true
    } catch (error) {
      console.error('验证会话时出错:', error)
      logout()
      return false
    }
  }

  const getCurrentUserLevel = (): number => {
    return user?.user_level || 1
  }

  return (
    <AuthContext.Provider value={{
      user,
      isAuthenticated: !!user,
      guestMode,
      enterGuestMode,
      login,
      register,
      logout,
      loading,
      refreshUser,
      validateSession,
      getCurrentUserLevel
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}