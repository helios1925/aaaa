# 02 权限码与接口映射

> 文档版本：v1.0（2026-12-21）
> 权限目录依据：[PROJECT_SPEC_V3.md](../../prd/PROJECT_SPEC_V3.md) §5.2
> 接口依据：`src/modules/*/api.py` 实际挂载的 `require_permission(...)`
> 说明：除 `/health` 外，本文所有接口路径省略统一前缀 `/api/v1`。

---

## 1. 总览

- 10 个模块，47 个权限码，格式 `<模块>:<动作>`。
- 内置 `admin` 角色拥有全部 47 项权限；内置 `operator` 角色默认拥有 11 项权限（智能助手 MVP 起新增 `assistant:chat`）。
- 内置 `admin` 用户 `is_superuser = true` 且绑定 `admin` 角色；超管即使没有任何角色也放行全部受保护接口。
- 权限码与接口的对应关系以代码为准；同一权限码可覆盖多个接口。

| 模块 | 权限码数 | operator 拥有数 | 主要前端菜单 |
| --- | ---: | ---: | --- |
| user | 4 | 1 | 系统管理 › 用户管理 `/system/users` |
| role | 5 | 1 | 系统管理 › 角色管理 `/system/roles` |
| permission | 4 | 1 | 系统管理 › 权限管理 `/system/permissions` |
| provider | 5 | 1 | 模型供应商 `/models/providers` |
| model | 4 | 1 | 模型管理 `/models` |
| prompt | 6 | 1 | Prompt 管理 `/prompts` |
| knowledge | 6 | 1 | 知识库 `/knowledge` |
| tool | 5 | 1 | 工具管理 `/tools` |
| agent | 7 | 2 | Agent 管理 `/agents` |
| assistant | 1 | 1 | 智能助手 `/assistant` |
| **合计** | **47** | **11** | |

角色授权矩阵：

| 角色 | 权限数 | 权限码 |
| --- | ---: | --- |
| `admin` | 47 | 全部 47 个权限码 |
| `operator` | 11 | `user:list`、`role:list`、`permission:list`、`provider:list`、`model:list`、`prompt:list`、`knowledge:list`、`tool:list`、`agent:list`、`agent:read`、`assistant:chat` |

> 说明：operator 默认权限来自 `init_data.OPERATOR_READONLY_PERMS`（历史名称保留，现含助手调用）；除 `assistant:chat` 外不包含任何写操作权限。

---

## 2. 权限码明细

下文表格中：

- “operator”列表示内置 operator 角色默认是否拥有该权限；
- “admin”默认拥有全部权限，不再逐行标注；
- 前端菜单/路由依据 PRD §5.2 与 FR-RBAC-04。

### 2.1 user 模块（4 码）

| 权限码 | 名称 | 覆盖后端接口 | operator | 前端菜单/路由 |
| --- | --- | --- | :---: | --- |
| `user:list` | 查看用户 | `GET /users/search`、`GET /users`、`GET /users/{user_id}`、`GET /users/{user_id}/roles` | 是 | 系统管理 › 用户管理 `/system/users` |
| `user:create` | 创建用户 | `POST /users` | 否 | 用户管理「新建」按钮 |
| `user:delete` | 删除用户 | `DELETE /users/{user_id}` | 否 | 用户管理「删除」按钮 |
| `user:assign-role` | 分配角色 | `PUT /users/{user_id}/roles` | 否 | 用户管理「分配角色」弹窗 |

### 2.2 role 模块（5 码）

| 权限码 | 名称 | 覆盖后端接口 | operator | 前端菜单/路由 |
| --- | --- | --- | :---: | --- |
| `role:list` | 查看角色 | `GET /roles/search`、`GET /roles/`、`GET /roles/{role_id}` | 是 | 系统管理 › 角色管理 `/system/roles` |
| `role:create` | 创建角色 | `POST /roles` | 否 | 角色管理「新建」按钮 |
| `role:update` | 修改角色 | `PUT /roles/{role_id}` | 否 | 角色管理「编辑」按钮 |
| `role:delete` | 删除角色 | `DELETE /roles/{role_id}` | 否 | 角色管理「删除」按钮 |
| `role:assign-permission` | 分配权限 | `PUT /roles/{role_id}/permissions` | 否 | 角色管理「分配权限」弹窗 |

### 2.3 permission 模块（4 码）

| 权限码 | 名称 | 覆盖后端接口 | operator | 前端菜单/路由 |
| --- | --- | --- | :---: | --- |
| `permission:list` | 查看权限 | `GET /permissions/search`、`GET /permissions/`、`GET /permissions/{permission_id}` | 是 | 系统管理 › 权限管理 `/system/permissions` |
| `permission:create` | 创建权限 | `POST /permissions` | 否 | 权限管理「新建」按钮 |
| `permission:update` | 修改权限 | `PUT /permissions/{permission_id}` | 否 | 权限管理「编辑」按钮 |
| `permission:delete` | 删除权限 | `DELETE /permissions/{permission_id}` | 否 | 权限管理「删除」按钮 |

### 2.4 provider 模块（5 码）

| 权限码 | 名称 | 覆盖后端接口 | operator | 前端菜单/路由 |
| --- | --- | --- | :---: | --- |
| `provider:list` | 查看供应商 | `GET /providers`、`GET /providers/{provider_id}` | 是 | 模型供应商 `/models/providers` |
| `provider:create` | 创建供应商 | `POST /providers` | 否 | 供应商页「新建」按钮 |
| `provider:update` | 修改供应商 | `PUT /providers/{provider_id}` | 否 | 供应商页「编辑」按钮 |
| `provider:delete` | 删除供应商 | `DELETE /providers/{provider_id}` | 否 | 供应商页「删除」按钮 |
| `provider:test` | 测试供应商 | `POST /providers/{provider_id}/test` | 否 | 供应商页「测试连接」按钮 |

### 2.5 model 模块（4 码）

| 权限码 | 名称 | 覆盖后端接口 | operator | 前端菜单/路由 |
| --- | --- | --- | :---: | --- |
| `model:list` | 查看模型 | `GET /models`、`GET /models/{model_id}` | 是 | 模型管理 `/models`；模型测试 `/models/:id/test` |
| `model:create` | 创建模型 | `POST /models` | 否 | 模型管理「新建」/`/models/create` |
| `model:update` | 修改模型 | `PUT /models/{model_id}` | 否 | 模型管理「编辑」/`/models/:id/edit` |
| `model:delete` | 删除模型 | `DELETE /models/{model_id}` | 否 | 模型管理「删除」按钮 |

> 模型测试页 `/models/:id/test` 没有对应后端测试接口，前端守卫使用 `model:list`，不单独设 `model:test`。

### 2.6 prompt 模块（6 码）

| 权限码 | 名称 | 覆盖后端接口 | operator | 前端菜单/路由 |
| --- | --- | --- | :---: | --- |
| `prompt:list` | 查看 Prompt | `GET /prompts`、`GET /prompts/{prompt_id}`、`GET /prompts/{prompt_id}/versions` | 是 | Prompt 管理 `/prompts`、版本页 `/prompts/:id/versions` |
| `prompt:create` | 创建 Prompt | `POST /prompts` | 否 | Prompt 管理「新建」/`/prompts/create` |
| `prompt:update` | 修改 Prompt | `PUT /prompts/{prompt_id}` | 否 | Prompt 管理「编辑」/`/prompts/:id/edit` |
| `prompt:delete` | 删除 Prompt | `DELETE /prompts/{prompt_id}` | 否 | Prompt 管理「删除」按钮 |
| `prompt:publish` | 发布 Prompt | `POST /prompts/{prompt_id}/publish` | 否 | Prompt 详情「发布新版本」按钮 |
| `prompt:rollback` | 回滚 Prompt | `POST /prompts/{prompt_id}/rollback` | 否 | 版本页「回滚」按钮 |

### 2.7 knowledge 模块（6 码）

| 权限码 | 名称 | 覆盖后端接口 | operator | 前端菜单/路由 |
| --- | --- | --- | :---: | --- |
| `knowledge:list` | 查看知识库 | `GET /knowledge-bases`、`GET /knowledge-bases/{kb_id}`、`GET /knowledge-bases/{kb_id}/documents`、`GET /knowledge-bases/{kb_id}/segments`、`GET /knowledge-bases/{kb_id}/documents/{doc_id}/segments` | 是 | 知识库 `/knowledge`、知识库详情 `/knowledge/:id`（含子页） |
| `knowledge:create` | 创建知识库 | `POST /knowledge-bases` | 否 | 知识库「新建」/`/knowledge/create` |
| `knowledge:update` | 修改知识库 | `PUT /knowledge-bases/{kb_id}`、`PUT /knowledge-bases/{kb_id}/config`、`PUT /knowledge-bases/{kb_id}/segments/{seg_id}` | 否 | 知识库「编辑」、分段设置、编辑分段 |
| `knowledge:delete` | 删除知识库 | `DELETE /knowledge-bases/{kb_id}`、`DELETE /knowledge-bases/{kb_id}/documents/{doc_id}`、`DELETE /knowledge-bases/{kb_id}/segments/{seg_id}` | 否 | 删除知识库/文档/分段 |
| `knowledge:upload` | 上传文档 | `POST /knowledge-bases/{kb_id}/documents`、`POST /knowledge-bases/{kb_id}/documents/{doc_id}/retry` | 否 | 「上传文档」「重试解析」按钮 |
| `knowledge:test` | 检索测试 | `POST /knowledge-bases/{kb_id}/retrieval-test` | 否 | 知识库检索测试 `/knowledge/:id/test` |

### 2.8 tool 模块（5 码）

| 权限码 | 名称 | 覆盖后端接口 | operator | 前端菜单/路由 |
| --- | --- | --- | :---: | --- |
| `tool:list` | 查看工具 | `GET /tools`、`GET /tools/{tool_id}` | 是 | 工具管理 `/tools`、工具详情 `/tools/:id` |
| `tool:create` | 创建工具 | `POST /tools` | 否 | 工具管理「新建」/`/tools/create` |
| `tool:update` | 修改工具 | `PUT /tools/{tool_id}`、`POST /tools/{tool_id}/enable`、`POST /tools/{tool_id}/disable` | 否 | 工具「编辑」「启用」「禁用」按钮 |
| `tool:delete` | 删除工具 | `DELETE /tools/{tool_id}` | 否 | 工具「删除」按钮 |
| `tool:test` | 测试工具 | `POST /tools/{tool_id}/test` | 否 | 工具「测试」按钮 |

### 2.9 agent 模块（7 码）

| 权限码 | 名称 | 覆盖后端接口 | operator | 前端菜单/路由 |
| --- | --- | --- | :---: | --- |
| `agent:list` | 查看 Agent 列表 | `GET /agents` | 是 | Agent 管理 `/agents` |
| `agent:read` | 查看 Agent 详情 | `GET /agents/{agent_id}`、`GET /agents/{agent_id}/versions` | 是 | Agent 详情 `/agents/:id`、版本页 `/agents/:id/versions`、测试/监控页（纯前端 Mock） |
| `agent:create` | 创建 Agent | `POST /agents` | 否 | Agent 管理「新建」/`/agents/create` |
| `agent:update` | 修改 Agent | `PUT /agents/{agent_id}` | 否 | Agent「编辑」/`/agents/:id/edit` |
| `agent:delete` | 删除 Agent | `DELETE /agents/{agent_id}` | 否 | Agent「删除」按钮 |
| `agent:publish` | 发布 Agent | `POST /agents/{agent_id}/publish`、`POST /agents/{agent_id}/start`、`POST /agents/{agent_id}/stop` | 否 | 「发布」「启动」「停止」按钮 |
| `agent:rollback` | 回滚 Agent | `POST /agents/{agent_id}/rollback` | 否 | 版本页「回滚」按钮 |

### 2.10 assistant 模块（1 码）

| 权限码 | 名称 | 覆盖后端接口 | operator | 前端菜单/路由 |
| --- | --- | --- | :---: | --- |
| `assistant:chat` | 使用智能助手 | `GET /assistant/models`、`POST /assistant/chat` | 是 | 智能助手 `/assistant` |

---

## 3. 特殊权限码说明

| 权限码 | 特殊点 |
| --- | --- |
| `user:assign-role` | 用户角色绑定是敏感操作，单独成码，不复用 `user:update`（当前也没有用户更新接口） |
| `role:assign-permission` | 角色权限分配单独成码，避免“能改角色名”等于“能给角色加任意权限” |
| `agent:list` vs `agent:read` | agent 模块唯一区分“列表”与“详情”的模块：列表用 `agent:list`，详情与版本列表用 `agent:read`；operator 两项都有 |
| `provider:test` / `tool:test` / `knowledge:test` | 测试类操作单独成码，避免只读用户触发外部调用或计算 |
| `model:test` | 不存在；模型测试页为前端模拟交互，守卫使用 `model:list` |
| `agent:publish` | 同时覆盖“发布版本”“启动 Agent”“停止 Agent”三个接口（`start`/`stop`/`publish`） |
| `tool:update` | 同时覆盖工具编辑与“启用/禁用” |
| `knowledge:upload` | 同时覆盖“上传文档”与“重试解析失败文档” |
| `knowledge:update` | 同时覆盖知识库编辑、检索/分段配置更新、分段编辑 |
| `knowledge:delete` | 同时覆盖知识库、文档、分段三类删除 |
| `role:assign`（历史码） | 旧库可能存在的历史权限，等价语义已由 `role:assign-permission` 承担；存量同步保留不删，但新目录不使用 |
| `user:update`（历史码） | 旧库可能存在的历史权限；当前没有用户更新接口，新目录不使用，存量同步保留不删 |
| `agent:*` 等通配（历史码） | 旧库可能保留的模块通配权限；判定逻辑继续支持，例如 `agent:*` 可放行全部 agent 动作 |

---

## 4. 前端菜单与路由映射

依据 PRD FR-RBAC-04。前端 `hasPermission(code)` 的判定规则：

1. `is_superuser === true` → 恒真；
2. 权限集合包含 `code`；
3. 权限集合包含 `<module>:*`。

| 前端菜单 / 路由 | 所需权限 |
| --- | --- |
| 工作台 `/`、`/profile`、`/settings` | 仅需登录 |
| Agent 管理 `/agents` | `agent:list`（“新建”按钮需 `agent:create`） |
| `/agents/create`、`/agents/:id/edit` | `agent:create` / `agent:update` |
| `/agents/:id`、`/agents/:id/versions`、`/agents/:id/test`、`/agents/:id/monitor` | `agent:read`（测试/监控页为纯前端 Mock） |
| 模型管理 `/models`、`/models/create`、`/models/:id/edit` | `model:list` / `model:create` / `model:update` |
| 模型测试 `/models/:id/test` | `model:list` |
| 模型供应商 `/models/providers` | `provider:list`（其余动作对应 `provider:create/update/delete/test`） |
| Prompt 管理 `/prompts`、`/prompts/create`、`/prompts/:id/edit`、`/prompts/:id/versions` | `prompt:list` / `prompt:create` / `prompt:update` / `prompt:list` |
| 知识库 `/knowledge`、`/knowledge/create`、`/knowledge/:id`（含子页） | `knowledge:list` / `knowledge:create` / `knowledge:list`；`/knowledge/:id/test` → `knowledge:test`；其余动作对应 `knowledge:update/delete/upload` |
| 工具管理 `/tools`、`/tools/create`、`/tools/:id` | `tool:list` / `tool:create` / `tool:list`；其余动作对应 `tool:update/delete/test` |
| 系统管理 › 用户管理 `/system/users` | `user:list`（分配角色需 `user:assign-role`，创建/删除需 `user:create`/`user:delete`） |
| 系统管理 › 角色管理 `/system/roles` | `role:list`（创建/编辑/删除/分配权限需 `role:create/update/delete/assign-permission`） |
| 系统管理 › 权限管理 `/system/permissions` | `permission:list`（创建/编辑/删除需 `permission:create/update/delete`） |
| 对话日志 `/conversations`、数据统计 `/analytics`、API 密钥 `/system/api-keys`、审计日志 `/system/audit`、告警规则 `/system/alerts`、系统配置 `/system/settings` | 后端模块尚未实现，本期不绑定权限码，登录用户保持可见 |

---

## 5. 覆盖核对

| 类别 | 数量 | 说明 |
| --- | ---: | --- |
| 权限码 | 47 | 10 个模块，全部落在至少一个接口上 |
| 受保护写接口 | 46 | 全部声明权限码；operator 访问均返回 403（`assistant:chat` 除外） |
| 受保护只读接口 | 28 | 全部声明 `:list` 或 `agent:read`；operator 访问均返回 200 |
| 仅需登录接口 | 3 | `GET /auth/me`、`GET /users/me`、`POST /rbac/check` |
| 公开接口 | 4 | `GET /health`、`GET/POST /captcha`、`POST /auth/login` |
| 未实现接口 | — | `POST /auth/refresh` 本期未实现 |

写接口按模块分布（合计 45）：

| 模块 | 写接口数 | 涉及权限码 |
| --- | ---: | --- |
| user | 3 | `user:create`、`user:delete`、`user:assign-role` |
| role | 4 | `role:create`、`role:update`、`role:delete`、`role:assign-permission` |
| permission | 3 | `permission:create`、`permission:update`、`permission:delete` |
| provider | 4 | `provider:create`、`provider:update`、`provider:delete`、`provider:test` |
| model | 3 | `model:create`、`model:update`、`model:delete` |
| prompt | 5 | `prompt:create`、`prompt:update`、`prompt:delete`、`prompt:publish`、`prompt:rollback` |
| knowledge | 10 | `knowledge:create`、`knowledge:update`（3 接口）、`knowledge:delete`（3 接口）、`knowledge:upload`（2 接口）、`knowledge:test` |
| tool | 6 | `tool:create`、`tool:update`（3 接口）、`tool:delete`、`tool:test` |
| agent | 7 | `agent:create`、`agent:update`、`agent:delete`、`agent:publish`（3 接口）、`agent:rollback` |

只读接口按模块分布（合计 27）：

| 模块 | 只读接口数 | 权限码 |
| --- | ---: | --- |
| user | 4 | `user:list` |
| role | 3 | `role:list` |
| permission | 3 | `permission:list` |
| provider | 2 | `provider:list` |
| model | 2 | `model:list` |
| prompt | 3 | `prompt:list` |
| knowledge | 5 | `knowledge:list` |
| tool | 2 | `tool:list` |
| agent | 3 | `agent:list`（1）、`agent:read`（2） |
