interface RoutePermissionRule {
  pattern: RegExp
  code: string
}

/**
 * 前端路由 → 权限码映射（与 PRD V3 FR-RBAC-04 保持一致）。
 * 顺序敏感：更具体的规则放在更宽泛的规则之前。
 */
const ROUTE_PERMISSION_RULES: RoutePermissionRule[] = [
  // Assistant
  { pattern: /^\/assistant\/?$/, code: 'assistant:chat' },
  // Agent
  { pattern: /^\/agents\/create\/?$/, code: 'agent:create' },
  { pattern: /^\/agents\/[^/]+\/edit\/?$/, code: 'agent:update' },
  { pattern: /^\/agents\/[^/]+(?:\/(?:test|versions|monitor))?\/?$/, code: 'agent:read' },
  { pattern: /^\/agents\/?$/, code: 'agent:list' },
  // Model
  { pattern: /^\/models\/providers\/?$/, code: 'provider:list' },
  { pattern: /^\/models\/create\/?$/, code: 'model:create' },
  { pattern: /^\/models\/[^/]+\/edit\/?$/, code: 'model:update' },
  { pattern: /^\/models\/[^/]+\/test\/?$/, code: 'model:list' },
  { pattern: /^\/models\/?$/, code: 'model:list' },
  // Prompt
  { pattern: /^\/prompts\/create\/?$/, code: 'prompt:create' },
  { pattern: /^\/prompts\/[^/]+\/edit\/?$/, code: 'prompt:update' },
  { pattern: /^\/prompts\/[^/]+\/versions\/?$/, code: 'prompt:list' },
  { pattern: /^\/prompts\/?$/, code: 'prompt:list' },
  // Knowledge
  { pattern: /^\/knowledge\/create\/?$/, code: 'knowledge:create' },
  { pattern: /^\/knowledge\/[^/]+\/test\/?$/, code: 'knowledge:test' },
  { pattern: /^\/knowledge\/[^/]+(?:\/(?:documents|segments))?\/?$/, code: 'knowledge:list' },
  { pattern: /^\/knowledge\/?$/, code: 'knowledge:list' },
  // Tool
  { pattern: /^\/tools\/create\/?$/, code: 'tool:create' },
  { pattern: /^\/tools\/[^/]+\/?$/, code: 'tool:list' },
  { pattern: /^\/tools\/?$/, code: 'tool:list' },
  // System
  { pattern: /^\/system\/users\/?$/, code: 'user:list' },
  { pattern: /^\/system\/roles\/?$/, code: 'role:list' },
  { pattern: /^\/system\/permissions\/?$/, code: 'permission:list' },
]

/**
 * 返回路径所需权限码；`null` 表示仅需登录。
 * 对话日志、数据统计、API 密钥、审计日志、告警规则、系统配置、个人页、
 * 工作台与 403 页面在本期仅要求登录。
 */
export function getRequiredPermission(pathname: string): string | null {
  const normalized = pathname.split('?')[0]
  const rule = ROUTE_PERMISSION_RULES.find((item) => item.pattern.test(normalized))
  return rule ? rule.code : null
}
