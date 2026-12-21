import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '@/auth/authContextValue'
import { getRequiredPermission } from '@/auth/routePermissions'

/** 路由级权限守卫：无权限时重定向到 /403，未要求权限码的页面直接放行。 */
export default function RoutePermissionGuard() {
  const location = useLocation()
  const { loading, hasPermission } = useAuth()
  const required = getRequiredPermission(location.pathname)

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center p-10 text-sm text-muted-foreground">
        正在加载权限…
      </div>
    )
  }

  if (required && !hasPermission(required)) {
    return <Navigate to="/403" replace state={{ from: location.pathname, required }} />
  }

  return <Outlet />
}
