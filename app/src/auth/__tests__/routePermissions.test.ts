import { describe, expect, it } from 'vitest'
import { getRequiredPermission } from '@/auth/routePermissions'

describe('getRequiredPermission', () => {
  it('智能助手路由映射', () => {
    expect(getRequiredPermission('/assistant')).toBe('assistant:chat')
    expect(getRequiredPermission('/assistant/')).toBe('assistant:chat')
  })

  it('Agent 路由映射', () => {
    expect(getRequiredPermission('/agents')).toBe('agent:list')
    expect(getRequiredPermission('/agents/create')).toBe('agent:create')
    expect(getRequiredPermission('/agents/12/edit')).toBe('agent:update')
    expect(getRequiredPermission('/agents/12')).toBe('agent:read')
    expect(getRequiredPermission('/agents/12/test')).toBe('agent:read')
    expect(getRequiredPermission('/agents/12/versions')).toBe('agent:read')
    expect(getRequiredPermission('/agents/12/monitor')).toBe('agent:read')
  })

  it('模型与供应商路由映射', () => {
    expect(getRequiredPermission('/models')).toBe('model:list')
    expect(getRequiredPermission('/models/create')).toBe('model:create')
    expect(getRequiredPermission('/models/3/edit')).toBe('model:update')
    expect(getRequiredPermission('/models/3/test')).toBe('model:list')
    expect(getRequiredPermission('/models/providers')).toBe('provider:list')
  })

  it('Prompt 与知识库路由映射', () => {
    expect(getRequiredPermission('/prompts')).toBe('prompt:list')
    expect(getRequiredPermission('/prompts/create')).toBe('prompt:create')
    expect(getRequiredPermission('/prompts/5/edit')).toBe('prompt:update')
    expect(getRequiredPermission('/prompts/5/versions')).toBe('prompt:list')
    expect(getRequiredPermission('/knowledge')).toBe('knowledge:list')
    expect(getRequiredPermission('/knowledge/create')).toBe('knowledge:create')
    expect(getRequiredPermission('/knowledge/2')).toBe('knowledge:list')
    expect(getRequiredPermission('/knowledge/2/documents')).toBe('knowledge:list')
    expect(getRequiredPermission('/knowledge/2/test')).toBe('knowledge:test')
  })

  it('工具与系统管理路由映射', () => {
    expect(getRequiredPermission('/tools')).toBe('tool:list')
    expect(getRequiredPermission('/tools/create')).toBe('tool:create')
    expect(getRequiredPermission('/tools/9')).toBe('tool:list')
    expect(getRequiredPermission('/system/users')).toBe('user:list')
    expect(getRequiredPermission('/system/roles')).toBe('role:list')
    expect(getRequiredPermission('/system/permissions')).toBe('permission:list')
  })

  it('仅需登录的页面返回 null', () => {
    expect(getRequiredPermission('/')).toBeNull()
    expect(getRequiredPermission('/profile')).toBeNull()
    expect(getRequiredPermission('/settings')).toBeNull()
    expect(getRequiredPermission('/conversations')).toBeNull()
    expect(getRequiredPermission('/analytics')).toBeNull()
    expect(getRequiredPermission('/system/api-keys')).toBeNull()
    expect(getRequiredPermission('/system/audit')).toBeNull()
    expect(getRequiredPermission('/403')).toBeNull()
  })
})
