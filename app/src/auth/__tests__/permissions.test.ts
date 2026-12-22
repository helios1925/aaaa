import { describe, expect, it } from 'vitest'
import { hasAnyPermission, hasPermission } from '@/auth/permissions'
import type { CurrentUser } from '@/auth/permissions'
import { ALL_PERMISSION_CODES, OPERATOR_PERMISSION_CODES, resolveMockUser } from '@/auth/mockPermissions'

function makeUser(overrides: Partial<CurrentUser>): CurrentUser {
  return {
    id: 10,
    username: 'tester',
    email: 'tester@example.com',
    is_active: true,
    is_superuser: false,
    roles: [],
    permissions: [],
    ...overrides,
  }
}

describe('hasPermission', () => {
  it('未登录用户一律无权限', () => {
    expect(hasPermission(null, 'agent:list')).toBe(false)
  })

  it('超级管理员豁免全部权限检查', () => {
    const user = makeUser({ is_superuser: true })
    expect(hasPermission(user, 'agent:delete')).toBe(true)
    expect(hasPermission(user, 'permission:delete')).toBe(true)
  })

  it('精确权限码匹配放行', () => {
    const user = makeUser({ permissions: ['agent:create'] })
    expect(hasPermission(user, 'agent:create')).toBe(true)
    expect(hasPermission(user, 'agent:list')).toBe(false)
  })

  it('模块通配权限覆盖同模块全部动作', () => {
    const user = makeUser({ permissions: ['agent:*'] })
    expect(hasPermission(user, 'agent:create')).toBe(true)
    expect(hasPermission(user, 'agent:rollback')).toBe(true)
    expect(hasPermission(user, 'user:list')).toBe(false)
  })

  it('空权限码视为无需权限', () => {
    expect(hasPermission(makeUser({}), '')).toBe(true)
  })
})

describe('hasAnyPermission', () => {
  it('任意一个权限命中即放行', () => {
    const user = makeUser({ permissions: ['agent:list'] })
    expect(hasAnyPermission(user, ['agent:create', 'agent:list'])).toBe(true)
    expect(hasAnyPermission(user, ['agent:create', 'agent:update'])).toBe(false)
  })
})

describe('Mock 权限目录', () => {
  it('包含 47 个权限码且无重复', () => {
    expect(ALL_PERMISSION_CODES).toHaveLength(47)
    expect(new Set(ALL_PERMISSION_CODES).size).toBe(47)
  })

  it('运营人员拥有 11 个默认权限', () => {
    const user = resolveMockUser('zhangsan')
    expect(user.permissions).toHaveLength(11)
    expect(user.permissions).toEqual(OPERATOR_PERMISSION_CODES)
    expect(hasPermission(user, 'agent:list')).toBe(true)
    expect(hasPermission(user, 'agent:read')).toBe(true)
    expect(hasPermission(user, 'assistant:chat')).toBe(true)
    expect(hasPermission(user, 'agent:create')).toBe(false)
  })

  it('admin 为超级管理员且拥有全部 47 个权限', () => {
    const user = resolveMockUser('admin')
    expect(user.is_superuser).toBe(true)
    expect(user.permissions).toHaveLength(47)
    expect(hasPermission(user, 'permission:delete')).toBe(true)
    expect(hasPermission(user, 'assistant:chat')).toBe(true)
  })

  it('guest 无角色、无权限且非超管', () => {
    const user = resolveMockUser('guest')
    expect(user.is_superuser).toBe(false)
    expect(user.roles).toEqual([])
    expect(user.permissions).toEqual([])
    expect(hasPermission(user, 'agent:list')).toBe(false)
  })
})
