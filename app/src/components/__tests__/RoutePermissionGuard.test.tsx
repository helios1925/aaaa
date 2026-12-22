import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { AuthContext } from '@/auth/authContextValue'
import RoutePermissionGuard from '@/components/RoutePermissionGuard'
import { OPERATOR_PERMISSION_CODES } from '@/auth/mockPermissions'
import { makeAuthValue, makeUser } from '@/test/authTestUtils'

function renderAt(path: string, user: ReturnType<typeof makeUser>) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthContext.Provider value={makeAuthValue(user)}>
        <Routes>
          <Route path="/403" element={<div>403 无权限</div>} />
          <Route element={<RoutePermissionGuard />}>
            <Route path="/agents/create" element={<div>创建 Agent 页面</div>} />
            <Route path="/agents" element={<div>Agent 列表页面</div>} />
            <Route path="/assistant" element={<div>智能助手页面</div>} />
            <Route path="/profile" element={<div>个人中心页面</div>} />
          </Route>
        </Routes>
      </AuthContext.Provider>
    </MemoryRouter>,
  )
}

describe('RoutePermissionGuard', () => {
  it('运营人员访问创建页 → 重定向 403', () => {
    const ops = makeUser({ permissions: OPERATOR_PERMISSION_CODES })
    renderAt('/agents/create', ops)
    expect(screen.getByText('403 无权限')).toBeTruthy()
    expect(screen.queryByText('创建 Agent 页面')).toBeNull()
  })

  it('拥有精确权限的用户可以访问创建页', () => {
    const creator = makeUser({ permissions: ['agent:create'] })
    renderAt('/agents/create', creator)
    expect(screen.getByText('创建 Agent 页面')).toBeTruthy()
  })

  it('无权限用户直达 /assistant → 重定向 403', () => {
    const guest = makeUser({ permissions: [] })
    renderAt('/assistant', guest)
    expect(screen.getByText('403 无权限')).toBeTruthy()
    expect(screen.queryByText('智能助手页面')).toBeNull()
  })

  it('持有 assistant:chat 的用户可以访问 /assistant', () => {
    const ops = makeUser({ permissions: ['assistant:chat'] })
    renderAt('/assistant', ops)
    expect(screen.getByText('智能助手页面')).toBeTruthy()
  })

  it('运营人员可以访问列表页', () => {
    const ops = makeUser({ permissions: OPERATOR_PERMISSION_CODES })
    renderAt('/agents', ops)
    expect(screen.getByText('Agent 列表页面')).toBeTruthy()
  })

  it('通配权限可访问对应模块页面', () => {
    const wild = makeUser({ permissions: ['agent:*'] })
    renderAt('/agents/create', wild)
    expect(screen.getByText('创建 Agent 页面')).toBeTruthy()
  })

  it('无任何权限的用户访问列表页 → 403', () => {
    const guest = makeUser()
    renderAt('/agents', guest)
    expect(screen.getByText('403 无权限')).toBeTruthy()
  })

  it('仅需登录的页面不拦截', () => {
    const guest = makeUser()
    renderAt('/profile', guest)
    expect(screen.getByText('个人中心页面')).toBeTruthy()
  })

  it('权限加载中不渲染页面', () => {
    const user = makeUser({ permissions: ['agent:create'] })
    render(
      <MemoryRouter initialEntries={['/agents/create']}>
        <AuthContext.Provider value={makeAuthValue(user, { loading: true })}>
          <Routes>
            <Route element={<RoutePermissionGuard />}>
              <Route path="/agents/create" element={<div>创建 Agent 页面</div>} />
            </Route>
          </Routes>
        </AuthContext.Provider>
      </MemoryRouter>,
    )
    expect(screen.getByText('正在加载权限…')).toBeTruthy()
    expect(screen.queryByText('创建 Agent 页面')).toBeNull()
  })
})
