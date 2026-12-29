import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import api from './api'

export interface User {
  id: string
  name: string
  email: string
  image?: string
  role?: 'SUPER_ADMIN' | 'ADMIN' | string
  permissions?: string[]
  status?: string
  workspace?: { owner: string; name: string } | null
}

interface AuthContextType {
  user: User | null
  token: string | null
  login: (email: string, password: string) => Promise<void>
  register: (name: string, email: string, password: string) => Promise<void>
  logout: () => Promise<void>
  hasPermission: (permission: string) => boolean
  isSuperAdmin: boolean
  isLoading: boolean
}

const AuthContext = createContext<AuthContextType | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const storedToken = localStorage.getItem('token')
    const storedUser = localStorage.getItem('user')
    if (storedToken && storedUser) {
      try {
        setToken(storedToken)
        setUser(JSON.parse(storedUser))
      } catch {
        localStorage.removeItem('token')
        localStorage.removeItem('user')
      }
    }
    setIsLoading(false)
  }, [])

  const persist = (newToken: string, newUser: User) => {
    localStorage.setItem('token', newToken)
    localStorage.setItem('user', JSON.stringify(newUser))
    setToken(newToken)
    setUser(newUser)
  }

  const login = async (email: string, password: string) => {
    const res = await api.post('/auth/login', { email, password })
    persist(res.data.token, res.data.user)
  }

  const register = async (name: string, email: string, password: string) => {
    const res = await api.post('/auth/register', { name, email, password })
    persist(res.data.token, res.data.user)
  }

  const logout = async () => {
    try {
      await api.post('/auth/logout')
    } catch {
      // Clear local session even if backend unreachable
    }
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    setToken(null)
    setUser(null)
  }

  const isSuperAdmin = user?.role === 'SUPER_ADMIN'
  const hasPermission = (permission: string) =>
    isSuperAdmin || Boolean(user?.permissions?.includes(permission))

  return (
    <AuthContext.Provider value={{ user, token, login, register, logout, hasPermission, isSuperAdmin, isLoading }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
