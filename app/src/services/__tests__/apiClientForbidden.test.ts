import { afterEach, describe, expect, it, vi } from 'vitest'
import { apiClient, tokenStorage } from '@/services/api/client'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('apiClient 403 处理', () => {
  it('403 时派发无权限事件、抛错且不清除登录态', async () => {
    tokenStorage.set('token-keep')
    const received: string[] = []
    const listener = (event: Event) => {
      received.push((event as CustomEvent<{ message: string }>).detail.message)
    }
    window.addEventListener('api:forbidden', listener)

    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ code: 403, message: '无权限：agent:create', data: null }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' },
      }),
    )
    vi.stubGlobal('fetch', fetchMock)

    await expect(apiClient.get('/agents')).rejects.toThrow('无权限：agent:create')

    expect(received).toEqual(['无权限：agent:create'])
    expect(tokenStorage.get()).toBe('token-keep')
    window.removeEventListener('api:forbidden', listener)
  })
})
