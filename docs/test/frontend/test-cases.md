# 前端 RBAC 授权与智能助手 · Mock 测试用例

> 模块：辰光 Agent 平台前端 RBAC 授权 + 智能助手页面
> 测试框架：Vitest 5 + jsdom + @testing-library/react
> 测试模式：Mock（`VITE_USE_MOCK=true`，由 `vitest.config.ts` 强制注入）
> 用例总数：61（12 个测试文件）
> 测试代码位置：`app/src/**/__tests__/`

---

## 1. 权限判定（`src/auth/__tests__/permissions.test.ts`）

| 编号 | 用例 | 前置条件 | 步骤 | 预期结果 |
|---|---|---|---|---|
| P-01 | 未登录用户无权限 | `user = null` | 调用 `hasPermission(null, 'agent:list')` | 返回 `false` |
| P-02 | 超管豁免 | `is_superuser = true` | 校验任意权限码 | 返回 `true` |
| P-03 | 精确权限码放行 | 权限含 `agent:create` | 分别校验 `agent:create` / `agent:list` | 前者 `true`，后者 `false` |
| P-04 | 模块通配放行 | 权限含 `agent:*` | 校验 `agent:create`、`agent:rollback`、`user:list` | 前两者 `true`，后者 `false` |
| P-05 | 空权限码 | 普通用户 | 校验 `''` | 返回 `true`（无需权限） |
| P-06 | 任意权限命中 | 权限含 `agent:list` | `hasAnyPermission(['agent:create','agent:list'])` | 返回 `true` |
| P-07 | 任意权限未命中 | 权限含 `agent:list` | `hasAnyPermission(['agent:create','agent:update'])` | 返回 `false` |
| P-08 | Mock 权限目录完整 | 导入 `ALL_PERMISSION_CODES` | 统计数量与去重 | 共 47 个且无重复 |
| P-09 | 运营人员权限集合 | 用户名 `zhangsan` | `resolveMockUser('zhangsan')` | 11 个默认权限；`agent:list`/`agent:read`/`assistant:chat` 为真，`agent:create` 为假 |
| P-10 | admin 与 guest 权限 | 用户名 `admin` / `guest` | `resolveMockUser(...)` | admin：超管 + 47 权限；guest：无角色、无权限、非超管 |

## 2. 路由权限映射（`src/auth/__tests__/routePermissions.test.ts`）

| 编号 | 用例 | 步骤 | 预期结果 |
|---|---|---|---|
| R-01 | Agent 路由映射 | `/agents`、`/agents/create`、`/agents/12/edit`、`/agents/12`、`/test`、`/versions`、`/monitor` | 分别映射 `agent:list`、`agent:create`、`agent:update`、`agent:read`（后三类均为 `agent:read`） |
| R-02 | 模型与供应商映射 | `/models`、`/models/create`、`/models/3/edit`、`/models/3/test`、`/models/providers` | `model:list`、`model:create`、`model:update`、`model:list`、`provider:list` |
| R-03 | Prompt 与知识库映射 | `/prompts`、`/prompts/create`、`/prompts/5/edit`、`/prompts/5/versions`、`/knowledge`、`/knowledge/create`、`/knowledge/2`、`/knowledge/2/documents`、`/knowledge/2/test` | 分别映射 `prompt:list`、`prompt:create`、`prompt:update`、`prompt:list`、`knowledge:list`、`knowledge:create`、`knowledge:list`、`knowledge:list`、`knowledge:test` |
| R-04 | 工具与系统管理映射 | `/tools`、`/tools/create`、`/tools/9`、`/system/users`、`/system/roles`、`/system/permissions` | `tool:list`、`tool:create`、`tool:list`、`user:list`、`role:list`、`permission:list` |
| R-05 | 仅需登录页面 | `/`、`/profile`、`/settings`、`/conversations`、`/analytics`、`/system/api-keys`、`/system/audit`、`/403` | 均返回 `null` |
| R-06 | 智能助手映射 | `/assistant`、`/assistant/` | 均映射 `assistant:chat` |

## 3. 按钮级权限（`src/components/__tests__/Can.test.tsx`）

| 编号 | 用例 | 预期结果 |
|---|---|---|
| C-01 | 有权限渲染子节点 | 「新建 Agent」可见 |
| C-02 | 无权限隐藏子节点 | 「新建 Agent」不在文档中 |
| C-03 | 通配权限放行 | `agent:*` 可渲染「删除 Agent」 |
| C-04 | 超管始终可见 | 超管可渲染「删除权限」 |
| C-05 | fallback 占位 | 无权限时渲染「只读」，隐藏原按钮 |

## 4. 路由守卫（`src/components/__tests__/RoutePermissionGuard.test.tsx`）

| 编号 | 用例 | 预期结果 |
|---|---|---|
| G-01 | 运营人员访问创建页 | 重定向到 `403 无权限` |
| G-02 | 精确权限用户访问创建页 | 渲染「创建 Agent 页面」 |
| G-03 | 运营人员访问列表页 | 渲染「Agent 列表页面」 |
| G-04 | 通配权限访问创建页 | 渲染「创建 Agent 页面」 |
| G-05 | 无权限用户访问列表页 | 重定向到 403 |
| G-06 | 仅需登录页面 | 直接渲染「个人中心页面」 |
| G-07 | 权限加载中 | 显示「正在加载权限…」，不渲染页面 |
| G-08 | 无权限用户直达 `/assistant` | 重定向到 403，不渲染智能助手页面 |
| G-09 | 持有 `assistant:chat` 的用户 | 渲染「智能助手页面」 |

## 5. 403 提示（`src/components/__tests__/ForbiddenToast.test.tsx`）

| 编号 | 用例 | 预期结果 |
|---|---|---|
| T-01 | 收到 403 事件 | 显示「无权限执行此操作」及具体权限码；不清空登录态 |
| T-02 | 事件无 message | 显示默认提示文案 |

## 6. Mock 认证服务（`src/services/__tests__/mockAuth.test.ts`）

| 编号 | 用例 | 预期结果 |
|---|---|---|
| M-01 | 未登录调用 `getMe` | 抛出「未登录」错误 |
| M-02 | admin 调用 `getMe` | 返回超管、47 个权限、admin 角色 |
| M-03 | 运营人员调用 `getMe` | 返回 11 个默认权限、operator 角色 |
| M-04 | guest 调用 `getMe` | 返回空角色、空权限 |
| M-05 | 登出 | 清除 token 与用户缓存，再调用 `getMe` 抛错 |

## 7. Mock 场景下的 API 403（`src/services/__tests__/apiClientForbidden.test.ts`）

| 编号 | 用例 | 预期结果 |
|---|---|---|
| A-01 | 后端返回 HTTP 403 | 派发 `api:forbidden` 事件且携带后端 message；抛出同文案错误；保留 token |

## 8. 菜单权限（`src/layouts/__tests__/DashboardLayout.test.tsx`）

| 编号 | 用例 | 预期结果 |
|---|---|---|
| L-01 | 运营人员菜单 | 业务菜单可见；系统管理可见，展开后用户/角色/权限可见；API 密钥等仅登录菜单可见 |
| L-02 | 无权限用户菜单 | 仅工作台/对话日志/数据统计与系统管理分组；业务菜单隐藏 |
| L-03 | 超管菜单 | 业务菜单、Prompt 管理、系统管理全部可见 |
| L-04 | 侧边栏用户信息 | 展示当前用户名与角色名称 |

## 9. `/auth/me` 真实 API 封装（`src/services/__tests__/apiAuthMe.test.ts`）

| 编号 | 用例 | 预期结果 |
|---|---|---|
| AM-01 | 携带 Bearer token 请求 `/auth/me` | 请求头包含 `Authorization: Bearer <token>`，返回用户对象 |
| AM-02 | `/auth/me` 返回 403 | 派发 `api:forbidden` 事件并抛出后端 message |

## 10. 登录态与 Mock 登录流程（`src/auth/__tests__/AuthProvider.test.tsx`）

| 编号 | 用例 | 预期结果 |
|---|---|---|
| AU-01 | Mock 登录 | 调用 `login` 后 `/auth/me` 返回用户并写入上下文，token 已保存 |
| AU-02 | 退出登录 | 用户上下文清空，token 清除 |
| AU-03 | 未登录访问受保护路由 | 重定向到登录页 |
| AU-04 | 已有 token 启动恢复 | 预置 token 与用户缓存后渲染 AuthProvider，自动调用 `getMe`，侧边栏显示已登录用户（zhangsan） |

## 11. 智能助手页面（`src/pages/assistant/__tests__/Chat.test.tsx`，10 例）

| 编号 | 用例 | 步骤 | 预期结果 |
|---|---|---|---|
| CH-01 | 加载模型与空态 | 渲染页面 | 出现模型名与"开始对话吧"引导 |
| CH-02 | 发送消息 | 输入"你好"并点击发送 | 用户消息上屏；调用 `chat` 时携带 `model_id=1` 与完整消息；助手回答上屏 |
| CH-03 | 服务失败 | `chat` 抛错 | 展示错误文案，保留用户消息 |
| CH-04 | 清空对话 | 发送后点击"清空对话" | 回到空态 |
| CH-05 | 无可用模型 | `getModels` 返回空数组 | 显示管理员配置提示，发送按钮禁用 |
| CH-06 | 空回答 | `chat` 返回 `content: ''` | 提示"模型未返回内容，请重试"，不插入空回答 |
| CH-07 | 发送中 | `chat` 挂起 | 输入框与发送按钮均禁用；回答到达后恢复 |
| CH-08 | 失败重试 | 首次失败后点击"重试" | 第二次请求成功；不重复追加用户消息 |
| CH-09 | 裁剪提示 | `chat` 返回 `truncated: true` | 显示"较早的对话已省略" |
| CH-10 | Markdown 渲染 | 回答为 `**加粗内容**` | 渲染出 `<strong>` 元素 |

## 12. 请求窗口（`src/pages/assistant/__tests__/messageWindow.test.ts`，3 例）

| 编号 | 用例 | 预期结果 |
|---|---|---|
| MW-01 | 未超过 50 条 | 原样返回（同一引用） |
| MW-02 | 超过 50 条 | 保留最近消息并丢弃窗口首条 assistant |
| MW-03 | 首条为 assistant | 丢弃到首条为 user |
