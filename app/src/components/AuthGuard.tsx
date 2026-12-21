import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/auth/authContextValue'
import { authService } from '@/services/auth'

interface AuthGuardProps {
  children: React.ReactNode
}

/** 登录守卫：未登录跳转 /login；已登录但用户信息加载失败同样回到登录页。 */
export default function AuthGuard({ children }: AuthGuardProps) {
  const location = useLocation()
  const { user, loading } = useAuth()

  if (!authService.isLoggedIn()) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-50 text-sm text-muted-foreground">
        正在验证登录状态…
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  return <>{children}</>
}
