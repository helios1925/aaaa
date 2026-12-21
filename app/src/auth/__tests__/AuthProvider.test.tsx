import { describe, expect, it } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { AuthProvider } from '@/auth/AuthContext'
import { useAuth } from '@/auth/authContextValue'
import AuthGuard from '@/components/AuthGuard'
import { tokenStorage } from '@/services/api/client'

function Probe() {
  const { user, loading, login, logout } = useAuth()
  return (
    <div>
      <span data-testid="loading">{String(loading)}</span>
      <span data-testid="username">{user?.username ?? 'none'}</span>
      <button
        onClick={() =>
          void login({
            username: 'admin',
            password: '123456',
            captcha_key: 'k',
            captcha_code: 'c',
          })
        }
      >
        登录
      </button>
      <button onClick={logout}>退出</button>
    </div>
  )
}

describe('AuthProvider（Mock 登录流程）', () => {
  it('登录后加载 /auth/me 并写入用户上下文', async () => {
    render(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    )

    expect(screen.getByTestId('username').textContent).toBe('none')

    fireEvent.click(screen.getByText('登录'))

    await waitFor(() =>
      expect(screen.getByTestId('username').textContent).toBe('admin'),
    )
    expect(tokenStorage.get()).toBeTruthy()
  })

  it('退出后清空用户与令牌', async () => {
    render(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    )
    fireEvent.click(screen.getByText('登录'))
    await waitFor(() =>
      expect(screen.getByTestId('username').textContent).toBe('admin'),
    )

    fireEvent.click(screen.getByText('退出'))
    await waitFor(() =>
      expect(screen.getByTestId('username').textContent).toBe('none'),
    )
    expect(tokenStorage.get()).toBeNull()
  })
})

describe('AuthProvider（已有令牌启动恢复）', () => {
  it('存在 token 时启动自动加载 /auth/me', async () => {
    tokenStorage.set('existing-token')
    localStorage.setItem('user', JSON.stringify({ id: 2, username: 'zhangsan' }))

    render(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    )

    await waitFor(() =>
      expect(screen.getByTestId('username').textContent).toBe('zhangsan'),
    )
  })
})

describe('AuthGuard（Mock 登录态）', () => {
  it('未登录时重定向到登录页', () => {
    render(
      <MemoryRouter initialEntries={['/agents']}>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<div>登录页面</div>} />
            <Route
              path="/agents"
              element={
                <AuthGuard>
                  <div>受保护页面</div>
                </AuthGuard>
              }
            />
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    )

    expect(screen.getByText('登录页面')).toBeTruthy()
    expect(screen.queryByText('受保护页面')).toBeNull()
  })
})
