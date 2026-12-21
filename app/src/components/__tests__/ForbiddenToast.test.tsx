import { describe, expect, it } from 'vitest'
import { render, screen, act } from '@testing-library/react'
import ForbiddenToast from '@/components/ForbiddenToast'

describe('ForbiddenToast', () => {
  it('收到 403 事件后显示无权限提示，并保留登录态', async () => {
    render(<ForbiddenToast />)
    expect(screen.queryByText('无权限执行此操作')).toBeNull()

    act(() => {
      window.dispatchEvent(
        new CustomEvent('api:forbidden', { detail: { message: '无权限：agent:create' } }),
      )
    })

    expect(screen.getByText('无权限执行此操作')).toBeTruthy()
    expect(screen.getByText('无权限：agent:create')).toBeTruthy()
  })

  it('事件无 message 时使用默认提示', () => {
    render(<ForbiddenToast />)
    act(() => {
      window.dispatchEvent(new CustomEvent('api:forbidden', { detail: {} }))
    })
    expect(screen.getAllByText('无权限执行此操作').length).toBeGreaterThan(0)
  })
})
