import type { CurrentUser } from '@/services/api/auth'

export type { CurrentUser, RoleBrief } from '@/services/api/auth'

/**
 * 判断用户是否具备指定权限码。
 * 规则：超级管理员豁免 → 精确码匹配 → `<模块>:*` 通配匹配。
 */
export function hasPermission(user: CurrentUser | null, code: string): boolean {
  if (!user) return false
  if (!code) return true
  if (user.is_superuser) return true
  if (user.permissions.includes(code)) return true
  const module = code.split(':', 1)[0]
  return user.permissions.includes(`${module}:*`)
}

/** 判断用户是否具备任意一个权限码。 */
export function hasAnyPermission(user: CurrentUser | null, codes: string[]): boolean {
  return codes.some((code) => hasPermission(user, code))
}
