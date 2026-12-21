import { createContext, useContext } from 'react'
import type { LoginRequest } from '@/services/auth'
import type { CurrentUser } from './permissions'

export interface AuthContextValue {
  user: CurrentUser | null
  loading: boolean
  error: string | null
  hasPermission: (code: string) => boolean
  isSuperuser: boolean
  login: (payload: LoginRequest) => Promise<void>
  logout: () => void
  refresh: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth 必须在 AuthProvider 内使用')
  }
  return ctx
}
