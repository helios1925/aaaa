import type { LoginRequest, TokenResponse, CaptchaResponse, CurrentUser } from '../api/auth'
import { tokenStorage } from '../api/client'
import { resolveMockUser } from '@/auth/mockPermissions'

const MOCK_USER_KEY = 'user'

function readMockUsername(): string {
  try {
    const raw = localStorage.getItem(MOCK_USER_KEY)
    if (!raw) return 'admin'
    const parsed = JSON.parse(raw) as { username?: string }
    return parsed.username || 'admin'
  } catch {
    return 'admin'
  }
}

// Mock 验证码（固定返回，前端自行生成图片）
export const mockAuthService = {
  async getCaptcha(): Promise<CaptchaResponse> {
    await new Promise((r) => setTimeout(r, 200))
    // 返回一个固定 key，mock 模式下登录时不校验验证码
    return { key: 'mock-captcha-key', image: '' }
  },

  async login(data: LoginRequest): Promise<TokenResponse> {
    await new Promise((r) => setTimeout(r, 800))
    if (!data.username || !data.password) throw new Error('请输入用户名和密码')
    const token = 'mock-token-' + Date.now()
    tokenStorage.set(token)
    localStorage.setItem(
      MOCK_USER_KEY,
      JSON.stringify({
        id: 1,
        username: data.username,
        email: `${data.username}@example.com`,
        is_active: true,
      }),
    )
    return { access_token: token, token_type: 'bearer' }
  },

  /** Mock 模式下按用户名返回用户、角色与权限码（admin 超管 / guest 无权限 / 其余运营只读）。 */
  async getMe(): Promise<CurrentUser> {
    await new Promise((r) => setTimeout(r, 120))
    if (!tokenStorage.get()) throw new Error('未登录或 token 已失效')
    return resolveMockUser(readMockUsername())
  },

  logout() {
    tokenStorage.remove()
    localStorage.removeItem(MOCK_USER_KEY)
  },

  isLoggedIn(): boolean {
    return !!tokenStorage.get()
  },
}
