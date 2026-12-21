import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { AuthContext } from '@/auth/authContextValue'
import Can from '@/components/Can'
import { makeAuthValue, makeUser } from '@/test/authTestUtils'

function renderWithAuth(user: ReturnType<typeof makeUser>, ui: React.ReactNode) {
  return render(
    <AuthContext.Provider value={makeAuthValue(user)}>{ui}</AuthContext.Provider>,
  )
}

describe('Can', () => {
  it('有权限时渲染子节点', () => {
    const user = makeUser({ permissions: ['agent:create'] })
    renderWithAuth(user, <Can code="agent:create"><button>新建 Agent</button></Can>)
    expect(screen.getByText('新建 Agent')).toBeTruthy()
  })

  it('无权限时不渲染子节点', () => {
    const user = makeUser({ permissions: ['agent:list'] })
    renderWithAuth(user, <Can code="agent:create"><button>新建 Agent</button></Can>)
    expect(screen.queryByText('新建 Agent')).toBeNull()
  })

  it('通配权限可以放行', () => {
    const user = makeUser({ permissions: ['agent:*'] })
    renderWithAuth(user, <Can code="agent:delete"><button>删除 Agent</button></Can>)
    expect(screen.getByText('删除 Agent')).toBeTruthy()
  })

  it('超级管理员始终可见', () => {
    const user = makeUser({ is_superuser: true })
    renderWithAuth(user, <Can code="permission:delete"><button>删除权限</button></Can>)
    expect(screen.getByText('删除权限')).toBeTruthy()
  })

  it('支持 fallback 占位', () => {
    const user = makeUser()
    renderWithAuth(
      user,
      <Can code="agent:create" fallback={<span>只读</span>}>
        <button>新建 Agent</button>
      </Can>,
    )
    expect(screen.getByText('只读')).toBeTruthy()
    expect(screen.queryByText('新建 Agent')).toBeNull()
  })
})
