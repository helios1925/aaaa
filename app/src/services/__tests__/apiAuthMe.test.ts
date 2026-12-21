import { afterEach, describe, expect, it, vi } from 'vitest'
import { apiAuthService } from '@/services/api/auth'
import { tokenStorage } from '@/services/api/client'
import { API_FORBIDDEN_EVENT } from '@/services/api/events'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('apiAuthService.getMe', () => {
  it('携带 Bearer token 请求 /auth/me 并返回用户', async () => {
    tokenStorage.set('token-abc')
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          code: 200,
          message: 'success',
          data: {
            id: 1,
            username: 'admin',
            email: 'admin@example.com',
            is_active: true,
            is_superuser: true,
            roles: [{ id: 1, code: 'admin', name: '管理员' }],
            permissions: ['agent:list'],
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    )
    vi.stubGlobal('fetch', fetchMock)

    const me = await apiAuthService.getMe()

    expect(me.username).toBe('admin')
    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toContain('/auth/me')
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer token-abc')
  })

  it('/auth/me 返回 403 时派发无权限事件并抛错', async () => {
    tokenStorage.set('token-abc')
    const events: string[] = []
    const listener = (event: Event) =>
      events.push((event as CustomEvent<{ message: string }>).detail.message)
    window.addEventListener(API_FORBIDDEN_EVENT, listener)
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ code: 403, message: '无权限：user:list', data: null }), {
          status: 403,
          headers: { 'Content-Type': 'application/json' },
        }),
      ),
    )

    await expect(apiAuthService.getMe()).rejects.toThrow('无权限：user:list')
    expect(events).toEqual(['无权限：user:list'])
    window.removeEventListener(API_FORBIDDEN_EVENT, listener)
  })
})
