import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { authService } from '@/services/auth'
import type { LoginRequest } from '@/services/auth'
import { hasPermission as checkPermission } from './permissions'
import type { CurrentUser } from './permissions'
import { AuthContext } from './authContextValue'
import type { AuthContextValue } from './authContextValue'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<CurrentUser | null>(null)
  const [loading, setLoading] = useState<boolean>(() => authService.isLoggedIn())
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    if (!authService.isLoggedIn()) {
      setUser(null)
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    try {
      const me = await authService.getMe()
      setUser(me)
    } catch (err: unknown) {
      authService.logout()
      setUser(null)
      setError(err instanceof Error ? err.message : '获取用户信息失败')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const login = useCallback(
    async (payload: LoginRequest) => {
      setError(null)
      await authService.login(payload)
      await refresh()
    },
    [refresh],
  )

  const logout = useCallback(() => {
    authService.logout()
    setUser(null)
    setError(null)
  }, [])

  const hasPermission = useCallback((code: string) => checkPermission(user, code), [user])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      error,
      hasPermission,
      isSuperuser: user?.is_superuser ?? false,
      login,
      logout,
      refresh,
    }),
    [user, loading, error, hasPermission, login, logout, refresh],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
