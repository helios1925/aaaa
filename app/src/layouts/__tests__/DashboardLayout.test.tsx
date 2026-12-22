import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { AuthContext } from '@/auth/authContextValue'
import DashboardLayout from '@/layouts/DashboardLayout'
import { OPERATOR_PERMISSION_CODES } from '@/auth/mockPermissions'
import { makeAuthValue, makeUser } from '@/test/authTestUtils'

function renderLayout(path: string, user: ReturnType<typeof makeUser>) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthContext.Provider value={makeAuthValue(user)}>
        <Routes>
          <Route element={<DashboardLayout />}>
            <Route path="/" element={<div>页面内容</div>} />
            <Route path="/agents" element={<div>页面内容</div>} />
          </Route>
        </Routes>
      </AuthContext.Provider>
    </MemoryRouter>,
  )
}

describe('DashboardLayout 菜单权限', () => {
  it('运营人员可见业务菜单与用户/角色/权限管理', () => {
    const ops = makeUser({ username: 'ops', permissions: OPERATOR_PERMISSION_CODES })
    renderLayout('/', ops)

    expect(screen.getByText('Agent管理')).toBeTruthy()
    expect(screen.getByText('知识库')).toBeTruthy()
    expect(screen.getByText('智能助手')).toBeTruthy()
    expect(screen.getByText('系统管理')).toBeTruthy()

    fireEvent.click(screen.getByText('系统管理'))
    expect(screen.getByText('用户管理')).toBeTruthy()
    expect(screen.getByText('角色管理')).toBeTruthy()
    expect(screen.getByText('权限管理')).toBeTruthy()
    // 无权限码的系统菜单本期仍对登录用户可见
    expect(screen.getByText('API密钥')).toBeTruthy()
  })

  it('无任何权限的用户只看到仅需登录的菜单', () => {
    const guest = makeUser({ username: 'guest', permissions: [] })
    renderLayout('/', guest)

    expect(screen.getByText('工作台')).toBeTruthy()
    expect(screen.getByText('对话日志')).toBeTruthy()
    expect(screen.getByText('数据统计')).toBeTruthy()
    expect(screen.queryByText('Agent管理')).toBeNull()
    expect(screen.queryByText('模型管理')).toBeNull()
    expect(screen.queryByText('智能助手')).toBeNull()
    // 系统管理分组仍可见（API 密钥、审计日志等本期仅需登录），但用户/角色/权限需权限码
    expect(screen.getByText('系统管理')).toBeTruthy()
    fireEvent.click(screen.getByText('系统管理'))
    expect(screen.queryByText('用户管理')).toBeNull()
    expect(screen.getByText('API密钥')).toBeTruthy()
  })

  it('超级管理员看到全部菜单', () => {
    const admin = makeUser({ username: 'admin', is_superuser: true })
    renderLayout('/', admin)

    expect(screen.getByText('Agent管理')).toBeTruthy()
    expect(screen.getByText('Prompt管理')).toBeTruthy()
    expect(screen.getByText('智能助手')).toBeTruthy()
    expect(screen.getByText('系统管理')).toBeTruthy()
  })

  it('侧边栏展示当前用户名与角色', () => {
    const ops = makeUser({
      username: 'zhangsan',
      roles: [{ id: 2, code: 'operator', name: '运营人员' }],
      permissions: OPERATOR_PERMISSION_CODES,
    })
    renderLayout('/', ops)

    expect(screen.getByText('zhangsan')).toBeTruthy()
    expect(screen.getByText('运营人员')).toBeTruthy()
  })
})
