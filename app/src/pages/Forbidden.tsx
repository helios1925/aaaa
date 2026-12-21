import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, ShieldX } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { useAuth } from '@/auth/authContextValue'

interface ForbiddenState {
  required?: string
  from?: string
}

export default function Forbidden() {
  const location = useLocation()
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const state = (location.state ?? {}) as ForbiddenState

  return (
    <div className="flex min-h-full items-center justify-center bg-gray-50 p-6">
      <Card className="w-full max-w-lg shadow-sm">
        <CardContent className="flex flex-col items-center px-8 py-12 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-50">
            <ShieldX className="h-9 w-9 text-amber-600" />
          </div>
          <p className="mt-6 text-5xl font-bold tracking-tight text-gray-900">403</p>
          <h1 className="mt-3 text-xl font-semibold text-gray-900">无权限访问</h1>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted-foreground">
            当前账号没有访问该页面的权限。如需开通，请联系管理员在「角色管理」中为你的角色分配对应权限码。
          </p>
          {state.required && (
            <p className="mt-4 rounded-md border border-gray-200 bg-gray-50 px-3 py-1.5 font-mono text-xs text-gray-600">
              所需权限：{state.required}
            </p>
          )}
          {user && (
            <p className="mt-2 text-xs text-muted-foreground">
              当前账号：{user.username} · {user.is_superuser ? '超级管理员' : user.roles.map((r) => r.name).join('、') || '无角色'}
            </p>
          )}
          <div className="mt-8 flex gap-3">
            <Button
              variant="outline"
              onClick={() => {
                logout()
                navigate('/login')
              }}
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              切换账号
            </Button>
            <Button asChild>
              <Link to="/">返回工作台</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
