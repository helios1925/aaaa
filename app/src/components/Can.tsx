import type { ReactNode } from 'react'
import { useAuth } from '@/auth/authContextValue'

interface CanProps {
  code: string
  children: ReactNode
  fallback?: ReactNode
}

/** 按钮/操作级权限控制：无权限时不渲染子节点。 */
export default function Can({ code, children, fallback = null }: CanProps) {
  const { hasPermission } = useAuth()
  return <>{hasPermission(code) ? children : fallback}</>
}
