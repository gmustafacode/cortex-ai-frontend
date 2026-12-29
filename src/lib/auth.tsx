import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react'
import api from './api'

export interface User {
  id?: string
  _id: string
  name: string
  email: string
  role: 'SUPER_ADMIN' | 'ADMIN' | string
  workspaceRole?: string
  permissions?: string[]
  image?: string | null
  status?: 'active' | 'suspended' | 'blocked'
  isActive?: boolean
  workspace?: { owner: string; name: string } | null
}

export interface WorkspaceSummary {
  _id: string
  ownerId: string
  name: string
  slug?: string | null
  plan?: string
  timezone?: string
  status?: string
}

export interface SubscriptionSummary {
  plan: string
  status: string
  unlimitedPosts: boolean
  unlimitedAi: boolean
  isComplimentary: boolean
}

export function isSafeRedirectPath(path?: string | null): boolean {
  if (!path || typeof path !== 'string') return false
  if (!path.startsWith('/') || path.startsWith('//')) return false
  if (path.startsWith('/login') || path.startsWith('/register') || path.startsWith('/super-admin/login')) {
    return false
  }
  return path.startsWith('/dashboard') || path.startsWith('/onboarding') || path.startsWith('/super-admin')
}

export function getPostLoginDestination(
  u: User | null,
  hasWorkspace = true,
  requestedRedirect?: string | null
): string {
  if (!u) return '/login'
  const safeRedirect = isSafeRedirectPath(requestedRedirect) ? requestedRedirect! : null

  if (u.role === 'SUPER_ADMIN') {
    if (safeRedirect && safeRedirect.startsWith('/super-admin')) return safeRedirect
    return '/super-admin'
  }

  if (!hasWorkspace) {
    return '/onboarding'
  }

  if (safeRedirect && safeRedirect.startsWith('/dashboard')) return safeRedirect
  return '/dashboard'
}

interface AuthContextType {
  user: User | null
  token: string | null
  workspace: WorkspaceSummary | null
  hasWorkspace: boolean
  subscription: SubscriptionSummary | null
  login: (email: string, password: string, redirect?: string | null) => Promise<{ user: User; destination: string }>
  superAdminLogin: (
    email: string,
    password: string,
    mfaCode?: string,
    redirect?: string | null
  ) => Promise<{ user: User; destination: string }>
  register: (name: string, email: string, password: string) => Promise<{ user: User; destination: string }>
  logout: () => void
  refreshSession: (overrideToken?: string) => Promise<{ user: User | null; hasWorkspace: boolean }>
  hasPermission: (permission: string) => boolean
  isSuperAdmin: boolean
  isLoading: boolean
}

const AuthContext = createContext<AuthContextType | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [workspace, setWorkspace] = useState<WorkspaceSummary | null>(null)
  const [hasWorkspace, setHasWorkspace] = useState<boolean>(true)
  const [subscription, setSubscription] = useState<SubscriptionSummary | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const clearSession = useCallback(() => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    localStorage.removeItem('selectedWorkspace')
    setToken(null)
    setUser(null)
    setWorkspace(null)
    setSubscription(null)
    setHasWorkspace(true)
  }, [])

  const refreshSession = useCallback(
    async (overrideToken?: string): Promise<{ user: User | null; hasWorkspace: boolean }> => {
      const activeToken = overrideToken || localStorage.getItem('token')
      if (!activeToken) {
        clearSession()
        return { user: null, hasWorkspace: false }
      }

      try {
        const res = await api.get('/auth/me', {
          headers: { Authorization: `Bearer ${activeToken}` },
        })
        const verifiedUser: User = res.data?.user
        if (!verifiedUser) {
          clearSession()
          return { user: null, hasWorkspace: false }
        }
        const ws: WorkspaceSummary | null = res.data?.workspace || null
        const hasWs =
          typeof res.data?.hasWorkspace === 'boolean'
            ? res.data.hasWorkspace
            : Boolean(ws?._id || verifiedUser.workspace?.owner)

        localStorage.setItem('token', activeToken)
        localStorage.setItem('user', JSON.stringify(verifiedUser))
        if (ws?._id) {
          localStorage.setItem('selectedWorkspace', ws._id)
        }
        setToken(activeToken)
        setUser(verifiedUser)
        setWorkspace(ws)
        setHasWorkspace(hasWs)
        setSubscription(res.data?.subscription || null)
        return { user: verifiedUser, hasWorkspace: hasWs }
      } catch (err: any) {
        const status = err?.response?.status
        if (status === 401 || status === 403 || status === 404) {
          clearSession()
          return { user: null, hasWorkspace: false }
        }
        // Network error: fall back to cached user snapshot cleanly without dropping valid offline state
        const storedUser = localStorage.getItem('user')
        if (storedUser) {
          try {
            const parsed = JSON.parse(storedUser)
            setToken(activeToken)
            setUser(parsed)
            const hasWs = Boolean(parsed?.workspace?.owner)
            setHasWorkspace(hasWs)
            return { user: parsed, hasWorkspace: hasWs }
          } catch {
            clearSession()
          }
        }
        return { user: null, hasWorkspace: false }
      }
    },
    [clearSession]
  )

  useEffect(() => {
    const storedToken = localStorage.getItem('token')
    if (!storedToken) {
      setIsLoading(false)
      return
    }
    refreshSession(storedToken).finally(() => setIsLoading(false))
  }, [refreshSession])

  const login = async (email: string, password: string, redirect?: string | null) => {
    const res = await api.post('/auth/login', { email, password })
    const { user: userData, token: newToken } = res.data
    localStorage.setItem('token', newToken)
    localStorage.setItem('user', JSON.stringify(userData))
    setToken(newToken)
    setUser(userData)
    const verified = await refreshSession(newToken)
    const resolvedUser = verified.user || userData
    const destination = getPostLoginDestination(resolvedUser, verified.hasWorkspace, redirect)
    return { user: resolvedUser, destination }
  }

  const superAdminLogin = async (
    email: string,
    password: string,
    mfaCode?: string,
    redirect?: string | null
  ) => {
    const res = await api.post('/super-admin/auth/login', {
      email,
      password,
      ...(mfaCode ? { mfaCode } : {}),
    })
    const { user: userData, token: newToken } = res.data
    localStorage.setItem('token', newToken)
    localStorage.setItem('user', JSON.stringify(userData))
    setToken(newToken)
    setUser(userData)
    const verified = await refreshSession(newToken)
    const resolvedUser = verified.user || userData
    const destination = getPostLoginDestination(resolvedUser, true, redirect)
    return { user: resolvedUser, destination }
  }

  const register = async (name: string, email: string, password: string) => {
    const res = await api.post('/auth/register', { name, email, password })
    const { user: userData, token: newToken } = res.data
    localStorage.setItem('token', newToken)
    localStorage.setItem('user', JSON.stringify(userData))
    setToken(newToken)
    setUser(userData)
    const verified = await refreshSession(newToken)
    const resolvedUser = verified.user || userData
    const destination = getPostLoginDestination(resolvedUser, verified.hasWorkspace)
    return { user: resolvedUser, destination }
  }

  const logout = () => {
    api.post('/auth/logout').catch(() => {})
    clearSession()
  }

  const isSuperAdmin = user?.role === 'SUPER_ADMIN'

  const hasPermission = (permission: string) => {
    if (!user) return false
    if (isSuperAdmin) return true
    if (Array.isArray(user.permissions) && user.permissions.includes(permission)) return true
    return user.role === 'ADMIN'
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        workspace,
        hasWorkspace,
        subscription,
        login,
        superAdminLogin,
        register,
        logout,
        refreshSession,
        hasPermission,
        isSuperAdmin,
        isLoading,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
