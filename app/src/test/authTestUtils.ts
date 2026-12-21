import { vi } from 'vitest'
import type { AuthContextValue } from '@/auth/authContextValue'
import type { CurrentUser } from '@/auth/permissions'

export function makeUser(overrides: Partial<CurrentUser> = {}): CurrentUser {
  return {
    id: 1,
    username: 'tester',
    email: 'tester@example.com',
    is_active: true,
    is_superuser: false,
    roles: [],
    permissions: [],
    ...overrides,
  }
}

export function makeAuthValue(
  user: CurrentUser | null,
  overrides: Partial<AuthContextValue> = {},
): AuthContextValue {
  return {
    user,
    loading: false,
    error: null,
    hasPermission: (code: string) =>
      !!user &&
      (user.is_superuser ||
        user.permissions.includes(code) ||
        user.permissions.includes(`${code.split(':', 1)[0]}:*`)),
    isSuperuser: user?.is_superuser ?? false,
    login: vi.fn(async () => {}),
    logout: vi.fn(),
    refresh: vi.fn(async () => {}),
    ...overrides,
  }
}
