import type { CurrentUser } from './permissions'

/** 与后端 init_data.PERM_DEFS 完全一致的 47 个权限码。 */
export const ALL_PERMISSION_CODES: string[] = [
  // user
  'user:list',
  'user:create',
  'user:delete',
  'user:assign-role',
  // role
  'role:list',
  'role:create',
  'role:update',
  'role:delete',
  'role:assign-permission',
  // permission
  'permission:list',
  'permission:create',
  'permission:update',
  'permission:delete',
  // provider
  'provider:list',
  'provider:create',
  'provider:update',
  'provider:delete',
  'provider:test',
  // model
  'model:list',
  'model:create',
  'model:update',
  'model:delete',
  // prompt
  'prompt:list',
  'prompt:create',
  'prompt:update',
  'prompt:delete',
  'prompt:publish',
  'prompt:rollback',
  // knowledge
  'knowledge:list',
  'knowledge:create',
  'knowledge:update',
  'knowledge:delete',
  'knowledge:upload',
  'knowledge:test',
  // tool
  'tool:list',
  'tool:create',
  'tool:update',
  'tool:delete',
  'tool:test',
  // agent
  'agent:list',
  'agent:read',
  'agent:create',
  'agent:update',
  'agent:delete',
  'agent:publish',
  'agent:rollback',
  // assistant
  'assistant:chat',
]

/** 运营人员默认权限（与后端 OPERATOR_READONLY_PERMS 一致）。 */
export const OPERATOR_PERMISSION_CODES: string[] = [
  'user:list',
  'role:list',
  'permission:list',
  'provider:list',
  'model:list',
  'prompt:list',
  'knowledge:list',
  'tool:list',
  'agent:list',
  'agent:read',
  'assistant:chat',
]

/** Mock 模式下按用户名解析当前用户：admin 超管、guest 无权限、其余为运营人员。 */
export function resolveMockUser(username: string): CurrentUser {
  const base = {
    id: username === 'admin' ? 1 : username === 'guest' ? 3 : 2,
    username,
    email: `${username}@example.com`,
    is_active: true,
  }

  if (username === 'admin') {
    return {
      ...base,
      is_superuser: true,
      roles: [{ id: 1, code: 'admin', name: '管理员' }],
      permissions: [...ALL_PERMISSION_CODES],
    }
  }

  if (username === 'guest') {
    return {
      ...base,
      is_superuser: false,
      roles: [],
      permissions: [],
    }
  }

  return {
    ...base,
    is_superuser: false,
    roles: [{ id: 2, code: 'operator', name: '运营人员' }],
    permissions: [...OPERATOR_PERMISSION_CODES],
  }
}
