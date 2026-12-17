# 辰光 Agent 平台 — 产品需求文档（PRD）V2

| 项目 | 内容 |
|---|---|
| 文档版本 | V2.0 |
| 文档状态 | 待评审（自审 → 人工评审） |
| 编写日期 | 2026-12-17 |
| 基线文档 | `docs/PROJECT_SPEC.md`（V1，2026-09-28） |
| 关联代码 | 后端 `src/`，前端 `app/` |
| 本期主题 | RBAC 模块（认证增强 + 授权落地）；智能助手仅占位 |

---

## 1. 修订说明与基线校准

V1 编写于项目早期，与当前代码已不一致。V2 以**可运行代码为准**重新校准，并叠加本期新需求。

| 项目 | V1 描述 | 当前代码实际 | V2 处理 |
|---|---|---|---|
| RBAC 数据模型与管理接口 | 已实现 | 已实现（users / roles / permissions / user_roles / role_permissions，含 CRUD 与分配接口） | 作为既有能力保留 |
| 认证 | 已实现（验证码 + 密码 + JWT 30 分钟） | 已实现，仅支持登录；无刷新 token | 保留并增强（见 FR-AUTH） |
| 授权 | 未提及 | **基本未落地**：仅 `/users/me` 与知识库上传挂载了 `get_current_user`，无权限码校验；`is_superuser` 未使用 | **本期核心建设内容** |
| 业务模块 | Agent/模型/Prompt/知识库/工具等待实现 | agent / model / provider / prompt / knowledge / tool 后端均已实现 | 纳入本期授权保护范围 |
| 对话日志 / 数据统计 / API Key / 审计日志 / 告警规则 / 系统配置 | 待实现 | 仍只有前端页面与 Mock/API 封装，后端无对应模块 | 明确为非本期范围 |
| 前端权限感知 | 未提及 | 仅 `AuthGuard` 判断 localStorage 是否有 token；菜单、路由、按钮不区分权限 | 本期补齐菜单/路由/按钮级权限控制 |
| 数据库 | MySQL + Redis + MinIO | 本地默认 SQLite（`chenguang.db`）+ fakeredis；Docker 提供可选 MySQL/Redis/MinIO | 不改变运行方式 |

---

## 2. 产品概述与本期意图

辰光 Agent 平台是企业级 AI Agent 管理平台，提供 Agent、模型/供应商、Prompt、知识库、工具等管理能力。当前功能已可启动并完成验证，下一步要面向"不同岗位的人使用同一套平台"交付：管理员、运营人员能各自只看到、只操作自己该接触的功能。

本期新增 **RBAC 模块**：

1. **认证（Authentication）**：确认"你是谁"。在现有登录基础上补齐会话续期（refresh token），让用户不必每 30 分钟重新登录。
2. **授权（Authorization）**：确认"你能做什么"。后端所有业务接口按权限码强制校验；前端按权限控制菜单、路由与按钮的可见性。

**智能助手**列为下一阶段规划，本期仅在文档中占位、预留命名空间，不做设计与实现。

### 2.1 目标（Goals）

- G1：平台所有受保护接口"未登录不可访问、无权限不可操作"，默认拒绝。
- G2：权限粒度到操作级（`<模块>:<动作>`），支持"能看不能改/能改不能删"等岗位差异。
- G3：管理员可在既有"用户/角色/权限"管理页面完成全部授权配置，权限变更**立即生效**。
- G4：登录态可自动续期，access token 过期不打断正常操作。
- G5：前端用户看不到自己无权使用的菜单、路由与操作按钮。
- G6：既有功能回归不受影响（除认证失败状态码按标准修正外，接口路径与成功响应结构不变）。

### 2.2 非目标（Non-Goals）

- 不做注册、找回密码、修改密码、第三方/SSO 登录。
- 不做数据级/行级权限、字段级权限（如"只能看自己创建的 Agent"）。
- 不做服务端登出、强制下线、token 黑名单、refresh token 轮换与重放检测（本期明确选择方案 2）。
- 不做 API Key 鉴权、审计日志、登录日志持久化。
- 不做对话日志、数据统计、API Key 管理、告警规则、系统配置的后端实现与权限接入。
- 不实现智能助手任何具体功能。
- 不重做用户/角色/权限管理页面交互，仅在其上补权限控制与按需小修。

### 2.3 反目标（Anti-Goals，出现即视为失败）

- 任何业务接口在不登录的情况下仍可读写数据。
- 权限只在前端做（隐藏按钮）而后端不校验。
- 权限变更后需要重新登录才生效（权限被写入 JWT 并依赖其过期）。
- 超管被自己的权限配置锁死，或平台不存在任何可管理权限的账号。
- 为做权限控制而大规模改动既有业务模块的 Service/Repository 逻辑或破坏现有成功响应格式。

---

## 3. 用户与角色

| 角色 | 说明 | 典型诉求 |
|---|---|---|
| 超级管理员 | `users.is_superuser = true`，如内置 `admin` | 不受权限码限制，可管理全部功能 |
| 管理员（`admin` 角色） | 拥有全部权限码 | 管理用户、角色、权限及全部业务配置 |
| 运营人员（`operator` 角色） | 默认只读业务模块 | 查看与检索 Agent/模型/Prompt/知识库/工具，不能增删改 |
| 自定义角色 | 管理员在"角色管理"中自由组合权限 | 按岗位定制 |

说明：平台不新增"部门/岗位"概念；角色即权限集合。一个用户可拥有多个角色，其有效权限为所有角色权限的**并集**。

---

## 4. 功能需求

### 4.1 认证（FR-AUTH）

#### FR-AUTH-01 登录（保留既有）
- `POST /api/v1/auth/login`，请求体 `{username, password, captcha_key, captcha_code}`。
- 先校验图形验证码（Redis，5 分钟有效），再校验账号状态与 bcrypt 密码；成功后更新 `last_login`。
- 响应体在保留 `access_token`、`token_type` 的基础上，**新增 `refresh_token` 与 `expires_in`**（秒，等于 access token 有效期）：

```json
{
  "code": 200, "message": "success",
  "data": {
    "access_token": "<jwt>",
    "refresh_token": "<jwt>",
    "token_type": "bearer",
    "expires_in": 1800
  }
}
```

- 失败场景保持既有行为：验证码错误/过期、用户不存在、账号禁用、密码错误仍返回 **HTTP 200 + 既有业务码（10001–10004）** 与提示信息（登录页按表单错误展示，不触发刷新/跳转逻辑）。

#### FR-AUTH-02 令牌与刷新（新增）
- 两种 JWT：`access`（默认 30 分钟）与 `refresh`（默认 7 天，自登录时刻起算）。
- 载荷通过 `type` 字段区分（`access` / `refresh`）；**access 令牌不能用于刷新，refresh 令牌不能用于访问业务接口**。
- `POST /api/v1/auth/refresh`，请求体 `{refresh_token}`，无需登录态与权限码：
  - 校验 refresh token 签名、类型、有效期，并确认用户仍存在且 `is_active = true`；
  - 成功返回新的 `access_token`、`token_type`、`expires_in`（refresh token 不变，不轮换）；
  - 失败（过期、非法、类型不对、用户禁用/不存在）返回 **HTTP 401**。
- 有效期与密钥通过配置管理：`JWT_SECRET_KEY`、`ACCESS_TOKEN_EXPIRE_MINUTES=30`、`REFRESH_TOKEN_EXPIRE_DAYS=7`（`.env` / `settings` 注入，不再硬编码在 `jwt_utils.py`）。
- 不做服务端登出与黑名单；退出登录由前端清除本地令牌完成。

#### FR-AUTH-03 当前用户与有效权限（新增）
- `GET /api/v1/auth/me`（仅需登录，无权限码）：返回当前用户信息、角色与**有效权限码集合**：

```json
{
  "code": 200, "message": "success",
  "data": {
    "id": 1, "username": "admin", "email": "admin@example.com",
    "is_active": true, "is_superuser": true,
    "roles": [{"id": 1, "code": "admin", "name": "管理员"}],
    "permissions": ["user:list", "role:list", "agent:create", "..."]
  }
}
```

  - `permissions` 为该用户全部角色所拥有权限码去重后的列表。超管同样返回其角色权限（前端判定超管时以 `is_superuser` 为准）。
- 既有 `GET /api/v1/users/me` 保留兼容。

#### FR-AUTH-04 认证失败语义（修正）
- 访问受保护接口时：未携带 token、token 非法/过期、用户不存在/已禁用 → **HTTP 401**，body 为 `{code: 401, message: "...", data: null}`。
- 调 `/auth/refresh` 时：refresh token 无效/过期/类型不对、用户不存在/已禁用 → **HTTP 401**。
- 仅上述"访问受保护接口 / 刷新令牌"两类场景返回 HTTP 401；**`/auth/login` 的登录失败（验证码、用户不存在、密码错误、账号禁用）维持 HTTP 200 + 业务码 10001–10004**，不改变现有登录页处理。
- 前端 `apiClient` 依赖 HTTP 401 触发刷新/跳登录；当前后端用 `BizException(401)` 返回 HTTP 200，需修正为真实 HTTP 状态码（仅认证/授权类异常改变 HTTP 状态码，其他业务异常保持 HTTP 200 + 业务码不变）。前端 401 拦截必须**豁免** `/auth/login`、`/auth/refresh`、`/captcha` 路径，避免登录失败触发刷新或重定向循环。

#### FR-AUTH-05 前端登录态与自动续期
- 登录成功：保存 `access_token` 与 `refresh_token`，并加载 `/auth/me` 缓存用户与权限到前端全局状态。
- 请求返回 HTTP 401 时：若本地存在 `refresh_token` 且本次请求尚未重试过，则**只发起一次**刷新请求（并发请求共享同一个刷新 Promise），拿到新 access token 后重放原请求一次；刷新失败则清空全部本地登录态并跳转 `/login`。
- 页面刷新/启动：有 token 时先拉取 `/auth/me` 恢复权限；期间受保护页面可展示加载态；`/auth/me` 返回 401 走上述刷新流程。
- 退出登录：清除 `access_token`、`refresh_token`、缓存的用户与权限，跳转 `/login`。
- 登录页验证码、错误提示保持现状。

### 4.2 授权（FR-RBAC）

#### FR-RBAC-01 权限模型与判定规则
- 沿用既有模型：`User M:N Role M:N Permission`（`user_roles`、`role_permissions`），权限用 `code` 字符串标识。
- **权限码格式**：`<模块>:<动作>`，全小写，动作见 4.2.2 目录。
- **有效权限** = 用户所有角色的权限码并集。
- **通配**：拥有 `模块:*` 即拥有该模块全部动作权限（`agent:*` 覆盖 `agent:list/read/create/...`）。
- **超管豁免**：`user.is_superuser = true` 的用户通过任何权限校验（但仍必须已登录且账号启用）。
- **即时生效**：每次请求从数据库读取用户当前角色与权限，不把权限写入 JWT；管理员修改角色权限或用户角色后，下次请求即按新权限判定，无需重新登录。
- **默认拒绝**：除 4.2.1 白名单外，所有 `/api/v1/**` 接口必须"登录 + 声明权限码"；新增接口未声明权限码视为配置缺陷（通过自动化测试/自检覆盖，不允许漏网）。

#### 4.2.1 公开接口白名单（仅需登录以外的豁免）

| 接口 | 说明 |
|---|---|
| `GET /health` | 健康检查 |
| `GET /api/v1/captcha`、`POST /api/v1/captcha` | 获取/校验验证码（登录前使用） |
| `POST /api/v1/auth/login` | 登录 |
| `POST /api/v1/auth/refresh` | 刷新令牌 |

以下接口**仅需登录、无需权限码**：`GET /api/v1/auth/me`、`GET /api/v1/users/me`、（前端）`/profile`、`/settings` 页面。

#### 4.2.2 权限码目录与接口映射

采用操作级粒度（方案 B）。共有 9 个模块、46 个权限码：

| 模块 | 权限码 | 覆盖后端接口 / 操作 |
|---|---|---|
| user | `user:list` | `GET /users/search`、`GET /users`、`GET /users/{id}`、`GET /users/{id}/roles` |
| | `user:create` | `POST /users` |
| | `user:delete` | `DELETE /users/{id}` |
| | `user:assign-role` | `PUT /users/{id}/roles` |
| role | `role:list` | `GET /roles/search`、`GET /roles/`、`GET /roles/{id}` |
| | `role:create` | `POST /roles` |
| | `role:update` | `PUT /roles/{id}` |
| | `role:delete` | `DELETE /roles/{id}` |
| | `role:assign-permission` | `PUT /roles/{id}/permissions` |
| permission | `permission:list` | `GET /permissions/search`、`GET /permissions/`、`GET /permissions/{id}` |
| | `permission:create` | `POST /permissions` |
| | `permission:update` | `PUT /permissions/{id}` |
| | `permission:delete` | `DELETE /permissions/{id}` |
| provider | `provider:list` | `GET /providers`、`GET /providers/{id}` |
| | `provider:create` | `POST /providers` |
| | `provider:update` | `PUT /providers/{id}` |
| | `provider:delete` | `DELETE /providers/{id}` |
| | `provider:test` | `POST /providers/{id}/test` |
| model | `model:list` | `GET /models`、`GET /models/{id}` |
| | `model:create` | `POST /models` |
| | `model:update` | `PUT /models/{id}` |
| | `model:delete` | `DELETE /models/{id}` |
| prompt | `prompt:list` | `GET /prompts`、`GET /prompts/{id}`、`GET /prompts/{id}/versions` |
| | `prompt:create` | `POST /prompts` |
| | `prompt:update` | `PUT /prompts/{id}` |
| | `prompt:delete` | `DELETE /prompts/{id}` |
| | `prompt:publish` | `POST /prompts/{id}/publish` |
| | `prompt:rollback` | `POST /prompts/{id}/rollback` |
| knowledge | `knowledge:list` | `GET /knowledge-bases`、`GET /knowledge-bases/{kb_id}`、`GET .../documents`、`GET .../segments`、`GET .../documents/{doc_id}/segments` |
| | `knowledge:create` | `POST /knowledge-bases` |
| | `knowledge:update` | `PUT /knowledge-bases/{kb_id}`、`PUT .../config`、`PUT .../segments/{seg_id}` |
| | `knowledge:delete` | `DELETE /knowledge-bases/{kb_id}`、`DELETE .../documents/{doc_id}`、`DELETE .../segments/{seg_id}` |
| | `knowledge:upload` | `POST .../documents`、`POST .../documents/{doc_id}/retry` |
| | `knowledge:test` | `POST .../retrieval-test` |
| tool | `tool:list` | `GET /tools`、`GET /tools/{id}` |
| | `tool:create` | `POST /tools` |
| | `tool:update` | `PUT /tools/{id}`、`POST /tools/{id}/enable`、`POST /tools/{id}/disable` |
| | `tool:delete` | `DELETE /tools/{id}` |
| | `tool:test` | `POST /tools/{id}/test` |
| agent | `agent:list` | `GET /agents` |
| | `agent:read` | `GET /agents/{id}`、`GET /agents/{id}/versions` |
| | `agent:create` | `POST /agents` |
| | `agent:update` | `PUT /agents/{id}` |
| | `agent:delete` | `DELETE /agents/{id}` |
| | `agent:publish` | `POST /agents/{id}/publish`、`POST /agents/{id}/start`、`POST /agents/{id}/stop` |
| | `agent:rollback` | `POST /agents/{id}/rollback` |

说明：
- 接口路径前缀均为 `/api/v1`；"详情/子列表"归入 `:list` 还是 `:read`：`agent` 区分 `list`（列表）与 `read`（详情/版本），其余模块详情与列表统一归 `:list`，避免前端菜单与详情页权限不一致。
- 演示/测试类操作独立成码（`provider:test`、`tool:test`、`knowledge:test`），因为它们会触发外部调用或影响线上数据。
- 启停、重试这类状态操作归入所属资源的 `update` / `upload`，不单独设码。

#### FR-RBAC-03 后端实施要求
- 提供统一的 FastAPI 依赖（如 `require_permission("<code>")`），内部完成：解析并校验 access token → 查用户与角色权限 → 超管放行 → 匹配精确码或 `模块:*` 通配 → 通过返回 `User`。
- 每个受保护路由显式声明所需权限码；不存在"忘记加依赖也能访问"的默认开放路径。
- 无权限返回 **HTTP 403**，body `{code: 403, message: "无权限：<code>", data: null}`；未登录/令牌失败返回 HTTP 401（见 FR-AUTH-04）。
- 仅需登录的接口（`/auth/me`、`/users/me`）不带权限码，但同样执行登录态与账号启用校验（失败 401）。
- 权限校验不得改变各接口成功响应的结构；`get_current_user` 保留供仅需登录的接口使用。

#### FR-RBAC-04 初始权限与角色数据
- 更新 `init_data.py` 的权限种子为 4.2.2 的完整 46 项目录（含中文名称与描述，按模块归类），并定义默认角色权限：
  - `admin` 角色：全部 46 项权限；
  - `operator` 角色：各业务模块只读权限（provider/model/prompt/knowledge/tool/agent 的 `:list`，其中 agent 含 `:read`）+ `user:list`、`role:list`、`permission:list`；不含任何写操作。
  - 内置 `admin` 用户保持 `is_superuser = true` 并绑定 `admin` 角色。
- **存量数据库升级**：`init_data.py` 仅在用户表为空时执行，不能覆盖已有数据库。需提供幂等的权限同步逻辑（脚本或迁移），规则如下：
  1. **只增不删**：补充缺失的 46 个权限码；不删除数据库中已有的任何权限行与角色授权（旧种子遗留的通配权限 `agent:*`、`model:*`、`prompt:*`、`knowledge:*`、`tool:*` 及 `user:update`、`role:assign` 保留；通配权限按 FR-RBAC-01 继续有效，历史未绑定接口的权限视为未使用，管理员可自行删除）。
  2. **内置 `admin` 角色**：补齐全部 46 个具体权限码（不回收已有授权）。
  3. **内置 `operator` 角色**：按增量方式补齐 FR-RBAC-04 定义的默认只读权限（只添加缺失项，不移除管理员可能额外授予的权限）。
  4. **自定义角色与用户**：不做任何修改，不破坏其已有权限。
  5. 重复执行结果一致（幂等），不产生重复行。全新数据库的种子只创建 46 个具体权限码，不创建旧通配/遗留权限。
- 前端"用户管理/角色管理/权限管理"页面保持现有 CRUD 能力，并随权限码目录更新而可正常选择权限。

#### FR-RBAC-05 前端权限控制
- 登录后（或应用初始化 `/auth/me` 后）在前端全局状态中保存当前用户与有效权限，提供统一判断方法 `hasPermission(code)`：
  - `is_superuser === true` → 恒为真；
  - 权限集合包含 `code`；
  - 权限集合包含 `<模块>:*`。
- **菜单**：侧边栏菜单项绑定权限码，无权限则不渲染该项；某父级分组下所有子项均无权限时不渲染分组。
- **路由**：直接输入 URL 访问无权页面时，不渲染页面内容，重定向到统一的"无权限"提示页（如 `/403`）或登录页（未登录时）；`/profile`、`/settings`、工作台 `/` 仅需登录。
- **按钮/操作**：按 4.2.2 动作码隐藏（不推荐仅置灰）无权限的操作入口，覆盖各页面"新建/编辑/删除/分配角色/分配权限/发布/回滚/上传文档/重试/测试/测试连接/启停/编辑分段"等。

菜单与权限码映射：

| 前端菜单 / 路由 | 所需权限 |
|---|---|
| 工作台 `/`、`/profile`、`/settings` | 仅需登录 |
| Agent 管理 `/agents` | `agent:list`（列表页；"新建"按钮需 `agent:create`） |
| Agent 子页 `/agents/create`、`/agents/:id/edit` | `agent:create` / `agent:update` |
| Agent 子页 `/agents/:id`、`/agents/:id/versions`、`/agents/:id/test`、`/agents/:id/monitor` | `agent:read`（测试/监控页当前为纯前端 Mock，页面守卫按 `agent:read`，不单独设码） |
| 模型管理 `/models` | `model:list`（创建/编辑/删除分别需 `model:create`/`model:update`/`model:delete`） |
| 模型测试 `/models/:id/test` | `model:list`（当前为纯前端 Mock，不单独设码） |
| 模型供应商 `/models/providers` | `provider:list`（其余动作对应 `provider:create/update/delete/test`） |
| Prompt 管理 `/prompts` | `prompt:list`（其余动作对应 `prompt:create/update/delete/publish/rollback`） |
| 知识库 `/knowledge` | `knowledge:list`（其余动作对应 `knowledge:create/update/delete/upload/test`） |
| 工具管理 `/tools` | `tool:list`（其余动作对应 `tool:create/update/delete/test`） |
| 系统管理 › 用户管理 `/system/users` | `user:list`（分配角色需 `user:assign-role`，创建/删除需 `user:create`/`user:delete`） |
| 系统管理 › 角色管理 `/system/roles` | `role:list`（创建/编辑/删除/分配权限需 `role:create/update/delete/assign-permission`） |
| 系统管理 › 权限管理 `/system/permissions` | `permission:list`（创建/编辑/删除需 `permission:create/update/delete`） |
| 对话日志 `/conversations`、数据统计 `/analytics`、API 密钥 `/system/api-keys`、审计日志 `/system/audit`、告警规则 `/system/alerts`、系统配置 `/system/settings` | 后端模块尚未实现，本期不绑定权限码，登录用户保持可见；后续模块实现时按其 `模块:list` 等权限接入 |

- 无权限反馈：按钮隐藏后若用户仍通过其他途径触发请求收到 HTTP 403，前端提示"无权限执行此操作"（toast/提示条），不清空登录态、不跳转登录页。

---

### 4.3 智能助手（Roadmap 占位，本期不实现）

- **目标方向**：在平台内提供一个对话式智能助手入口，辅助用户完成平台内操作或问答（具体场景、交互形态、是否接入哪些模型/知识库均待定）。
- **本期约束**：不设计、不开发、不新增数据表、不在前端放置入口。
- **预留**：后续实现时权限码命名空间使用 `assistant:*`，数据表和接口设计在下一次需求对齐时确定。
- **上线前置**：待 RBAC 模块验收通过后单独立项。

---

## 5. 技术方案与取舍记录

### 5.1 权限粒度（已由需求方选择 B）

| 方案 | 描述 | 取舍 |
|---|---|---|
| A 模块级 | 每模块一个权限码，能进就能增删改查 | 权限码少（约 10 个），但无法区分"只看"与"能删" |
| **B 操作级（已选）** | `<模块>:<动作>`，46 个权限码，支持 `模块:*` 通配与超管豁免 | 精确匹配岗位差异与前端按钮；种子数据需重排，工作量中等 |
| C 读写二分 | 每模块 `:read` / `:write` | 约 20 个，但发布/测试等敏感操作与普通编辑同权 |

### 5.2 认证深度（已由需求方选择 2）

| 方案 | 描述 | 取舍 |
|---|---|---|
| 1 维持现状 | 仅 30 分钟单 token | 最省；频繁掉线，token 无续期 |
| **2 刷新 token（已选）** | 短时效 access + 长效 refresh，前端自动续期 | 体验好；无服务端登出/黑名单，实现成本低 |
| 3 完整会话管理 | 刷新 token + 服务端登出/踢下线 + 改密作废 | 最完整，需要 Redis 黑名单与额外接口，超出本期需要 |

### 5.3 其他设计决策（实现方/评审方提议，可挑战）

- **权限校验实现方式**：FastAPI 依赖注入 `require_permission(code)`（显式挂在路由上，与既有 `Depends` 风格一致）而非全局中间件。全局中间件需要维护路径→权限映射表且易漏配；依赖注入使权限声明与接口定义同处一文件、便于代码评审。
- **刷新 token 形态**：无状态 JWT（含 `type=refresh`），不入库、不入 Redis。代价是无法单独吊销，符合方案 2 边界；换取零存储成本与水平扩展友好。
- **前端 token 存储位置**：access/refresh 均存 localStorage（沿用现有 `tokenStorage`）。选择原因：与现有客户端最小改动、无 Cookie/CSRF/CORS 连锁改造；风险（XSS 可窃取）作为已知限制记录，不做 Cookie 方案。
- **权限数据获取**：登录成功后单独调用 `GET /auth/me`，不把权限塞进 JWT。保证权限变更即时生效，且避免 JWT 体积随权限增多膨胀。
- **错误响应约定**：认证/授权失败使用真实 HTTP 401/403；其余 `BizException` 保持 HTTP 200 + 业务码，避免影响既有前端错误处理与测试。
- **"模块内详情"归码**：除 agent 外，`list` 同时覆盖列表与详情查看；`agent` 因版本/详情页涉及回滚入口与多次操作，将详情与版本列表独立为 `agent:read`。若评审认为应统一，可全部采用 `list` 覆盖详情。

---

## 6. 约束与依赖

- **技术栈**：后端 Python 3.13 + FastAPI + SQLAlchemy 2.0 async + Pydantic v2 + Alembic；本地默认 SQLite（`sqlite+aiosqlite:///./chenguang.db`）与 fakeredis，MySQL/Redis/MinIO 为可选项；前端 React 19 + TypeScript（严格模式）+ Vite + React Router v7，无全局状态库（本期权限状态可用 React Context/Hook 实现，不新增状态管理库）。
- **代码约定**：沿用模块五件套分层（api/service/repository/model/schema）、`ResponseSchema` / `PageResult`、`BizException`、`Depends` 注入链；前端服务层 Mock/API 切换机制保持不变（`VITE_USE_MOCK=false` 时走真实后端）。
- **兼容性**：数据库表结构本期无需变更（refresh token 无状态，不需要新表/字段）；既有接口路径不改；成功响应结构不改；登录响应只增字段。
- **安全**：JWT 密钥与有效期迁入配置（`.env`/`settings`）；移除日志中打印 token/验证码的调试输出；密码继续 bcrypt。
- **测试**：后端使用 pytest + pytest-asyncio；新增/修改接口需覆盖认证与授权用例；前端暂无测试运行器，验收以手工验证 + `npm run lint` / `npm run build` 通过为准。
- **启动脚本**：`start.bat` 保持 GBK + CRLF，不得破坏。

---

## 7. 验收标准

### 7.1 认证
- [ ] 携带正确验证码与账号密码调用 `/auth/login`，返回 `access_token`、`refresh_token`、`token_type`、`expires_in`。
- [ ] access token 过期后，用 refresh token 调用 `/auth/refresh` 返回新 access token，原 refresh token 仍可继续使用直至 7 天到期。
- [ ] 用 refresh token 访问业务接口被拒（401）；用 access token 调 `/auth/refresh` 被拒（401）。
- [ ] 用户被禁用或删除后，其 refresh token 刷新失败（401），access token 访问业务接口也失败（401）。
- [ ] 未带 token 访问任意受保护接口返回 HTTP 401；失败响应 body 含 `code`/`message`/`data`。
- [ ] 前端同时发出多个请求遇到 access 过期，只触发一次刷新，全部请求最终成功。
- [ ] 登出后本地两个 token 均被清除，再访问受保护页面跳转 `/login`。

### 7.2 授权
- [ ] 以无任何权限的普通用户访问 `GET /api/v1/agents` 返回 HTTP 403；分配 `agent:list` 后**同一 token 不重新登录**再次访问返回 200。
- [ ] 拥有 `agent:*` 的用户可执行 agent 的全部动作；拥有 `agent:list` 的用户只能调用列表/详情，调用 `POST /agents` 返回 403。
- [ ] `is_superuser=true` 且无任何角色的用户可访问所有受保护接口。
- [ ] 权限码目录 46 项全部落在至少一个接口上；除白名单与仅登录接口外，不存在无权限码声明的接口（自动化覆盖检查通过）。
- [ ] `operator` 角色账号登录后：业务模块菜单可见、无"新建/编辑/删除/发布/上传"等按钮；直接访问 `/agents/create` 被重定向到无权限提示页；调用写接口返回 403 且页面提示无权限、不掉登录态。
- [ ] `admin` 账号可完成用户、角色、权限的全部管理操作，菜单全部可见。
- [ ] 在角色管理页给某用户角色增/减权限后，该用户页面刷新即看到菜单与按钮变化。
- [ ] 既有业务功能（Agent/模型/Prompt/知识库/工具/用户/角色/权限的增删改查与上传、检索测试等）回归全部通过。

### 7.3 数据与初始化
- [ ] 全新数据库执行初始化后，`permissions` 表含 46 项权限，`admin`/`operator` 权限分配符合 FR-RBAC-04。
- [ ] 存量数据库执行权限同步后，权限目录补齐，重复执行结果一致（幂等），已有用户与自定义角色权限不丢失。
- [ ] 智能助手在界面、路由、接口、数据库中均无本期新增实现。

---

## 8. 影响范围（供后续实现计划参考）

- **后端**：`src/core/deps.py`（权限依赖）、`src/core/exceptions.py`（HTTP 401/403）、`src/core/config.py`（JWT 配置）、`src/utils/jwt_utils.py`（双令牌/类型校验）、`src/modules/auth/*`（登录响应、refresh、me）、`src/modules/*/api.py`（全部路由挂权限依赖）、`init_data.py`（权限种子与角色默认权限、存量同步逻辑）；`alembic/` 预计无结构迁移。
- **前端**：`app/src/services/api/client.ts`（自动刷新与重试）、`app/src/services/api/auth.ts`、`app/src/services/auth.ts`、`app/src/services/mock/auth.ts`（保持 Mock 模式可用）、新增权限 Context/Hook 与无权限页面、`app/src/components/AuthGuard.tsx`、`app/src/layouts/DashboardLayout.tsx`（菜单过滤）、`app/src/App.tsx`、`app/src/pages/**`（各列表/详情页按钮权限）。
- **文档**：本 PRD；如改动开发约定，同步 `CLAUDE.md` / `AGENTS.md`。

---

## 9. 待确认 / 开放问题

| # | 问题 | 当前处理（默认可挑战） |
|---|---|---|
| 1 | 种子中历史权限 `user:update` 无对应接口 | 已定：存量库保留不删（见 FR-RBAC-04），全新种子不创建 |
| 2 | 对话日志/数据统计等无后端模块的菜单是否隐藏 | 本期保持登录可见，不做权限绑定 |
| 3 | `agent` 的 `:read` 是否与其他模块统一为 `:list` 覆盖详情 | 本期按目录保留 `agent:read` |
| 4 | LocalStorage 存 refresh token 的 XSS 风险 | 接受，记录为已知限制；后续可升级为 HttpOnly Cookie |

---

## 10. 评审记录

### 第一轮：内部审查（2026-12-17，独立审查者按"能否据此排实现计划"检查）

| # | 发现 | 处理 |
|---|---|---|
| 1 | 存量库中的 `operator` 角色（当前仅 3 个查看权限）如何同步未说明 | 已在 FR-RBAC-04 明确：内置 `operator` 按增量补齐默认只读权限，不移除已有额外授权 |
| 2 | 登录失败是否返回 HTTP 401、业务码是否保持不明确，可能造成前端刷新/重定向循环 | 已在 FR-AUTH-01/04 明确：登录失败保持 HTTP 200 + 业务码 10001–10004；401 仅用于受保护接口与刷新接口；前端 401 拦截豁免认证路径 |
| 3 | 旧通配权限（`agent:*` 等）与 `user:update` 是删是留不明确 | 已在 FR-RBAC-04 明确：只增不删；存量库保留旧行且通配继续有效；新库不创建 |
| 4 | `/agents/:id`、`/agents/:id/test`、`/agents/:id/monitor`、`/models/:id/test` 页面守卫未覆盖 | 已在前端映射表补充：Agent 详情/版本/测试/监控按 `agent:read`，模型测试按 `model:list` |

### 第二轮：需求方人工审查

- 状态：已通过（2026-12-17）

---

## 11. 变更记录

| 日期 | 版本 | 变更 |
|---|---|---|
| 2026-09-28 | V1 | `docs/PROJECT_SPEC.md` 初版项目说明书 |
| 2026-12-17 | V2.0 | 基于代码现状校准基线；新增 RBAC 模块需求（认证增强 + 授权落地）；新增智能助手占位；补充技术取舍、验收标准与影响范围；完成第一轮内部审查并修订 |
