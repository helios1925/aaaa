import { describe, expect, it } from 'vitest'
import { mockAuthService } from '@/services/mock/auth'
import { tokenStorage } from '@/services/api/client'
import { ALL_PERMISSION_CODES, OPERATOR_PERMISSION_CODES } from '@/auth/mockPermissions'

function loginAs(username: string) {
  tokenStorage.set('mock-token-test')
  localStorage.setItem('user', JSON.stringify({ id: 1, username }))
}

describe('mockAuthService.getMe', () => {
  it('未登录时抛出错误', async () => {
    await expect(mockAuthService.getMe()).rejects.toThrow('未登录')
  })

  it('admin 返回超管与全部 46 个权限', async () => {
    loginAs('admin')
    const me = await mockAuthService.getMe()
    expect(me.username).toBe('admin')
    expect(me.is_superuser).toBe(true)
    expect(me.permissions).toHaveLength(ALL_PERMISSION_CODES.length)
    expect(me.roles[0].code).toBe('admin')
  })

  it('运营人员返回 10 个只读权限', async () => {
    loginAs('zhangsan')
    const me = await mockAuthService.getMe()
    expect(me.is_superuser).toBe(false)
    expect(me.roles[0].code).toBe('operator')
    expect(me.permissions).toEqual(OPERATOR_PERMISSION_CODES)
  })

  it('guest 返回空角色与空权限', async () => {
    loginAs('guest')
    const me = await mockAuthService.getMe()
    expect(me.is_superuser).toBe(false)
    expect(me.roles).toEqual([])
    expect(me.permissions).toEqual([])
  })

  it('登出后清除 token 与用户缓存', async () => {
    loginAs('admin')
    mockAuthService.logout()
    expect(tokenStorage.get()).toBeNull()
    expect(localStorage.getItem('user')).toBeNull()
    await expect(mockAuthService.getMe()).rejects.toThrow('未登录')
  })
})
