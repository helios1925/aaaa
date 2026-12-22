# 辰光 Agent 平台 — 全量产品需求文档（PRD）V3

| 项目 | 内容 |
|---|---|
| 文档版本 | V3.0（Full Version） |
| 文档状态 | 读者测试完成，待双审查体审核 |
| 编写日期 | 2026-12-18 |
| 文档类型 | 全量产品需求文档（整合版） |
| 整合来源 | `docs/PROJECT_SPEC.md`（V1 项目说明书，2026-09-28）；`docs/prd/PROJECT_SPEC_V2.md`（V2 增量 PRD，2026-12-17） |
| 事实基线 | 以当前可运行代码为准（后端 `src/`，前端 `app/`） |
| 本期范围 | 平台全量需求基线 + RBAC 模块（认证增强 + 授权落地）；智能助手仅占位 |

> **增量说明（2026-12-22）**：智能助手 MVP 已在独立增量 [ASSISTANT_MVP_PRD.md](ASSISTANT_MVP_PRD.md) 中定义并实现，权限码由 46 增至 47（新增 `assistant:chat`，`operator` 默认权限由 10 增至 11）。本文第 5、7 节中的「46 个权限码 / 9 个模块 / operator 10 码 / 智能助手不实现」为 RBAC 阶段的口径，现以增量 PRD 为准。

---

## 1. 整合说明与基线校准

V1 是项目早期的技术全貌说明书，部分内容已落后于代码；V2 是只描述 RBAC 与智能助手两个新增模块的增量 PRD。V3 将两者整合为一份**自包含的全量 PRD**：既有能力作为基线纳入，V2 的增量需求完整吸收，并按当前代码校准描述。

| 主题 | V1 描述 | V2 增量 | V3 整合处理 |
|---|---|---|---|
| 平台定位与技术架构 | 完整（前后端分离、技术栈、目录、分层、部署） | 未重复 | 收入第 2、3、10、11 节并按当前代码校准 |
| RBAC 数据模型与管理接口 | 已实现（users/roles/permissions 及关联表，含 CRUD 与分配接口） | 作为既有能力保留 | 见第 8 节数据模型、第 5 节授权需求 |
| 认证 | 验证码 + 密码 + JWT（30 分钟），仅登录 | 新增 refresh token、`/auth/me`、401/403 语义修正、前端自动续期 | 见第 4 节（FR-AUTH-01～05） |
| 授权 | 未提及 | 本期核心：46 个权限码、后端依赖校验、前端菜单/路由/按钮权限 | 见第 5 节（FR-RBAC-01～04） |
| 业务模块（Agent/模型/Prompt/知识库/工具等） | 列为后端待实现 | 标注为"当前代码已实现，纳入授权保护与回归基线" | 见第 6 节已有功能基线；对话日志/数据统计/系统管理扩展仍为规划中 |
| 前端页面 | 全部页面 UI + Mock 已实现，部分已对接真实后端 | 新增前端权限控制要求 | 见第 9 节路由与页面清单、第 5 节权限映射 |
| 数据库 | MySQL + Redis + MinIO | 现状为本地 SQLite + fakeredis，MySQL/Redis/MinIO 可选 | 见第 2 节、第 11 节与第 8 节；本期不新增表/字段 |
| 智能助手 | 未提及 | Roadmap 占位 | 见第 7 节 |

> 注：仓库内 V1 基线文件为 `docs/PROJECT_SPEC.md`。

---

## 2. 产品概述

辰光 Agent 平台是一个**企业级 AI Agent 管理平台**，提供 Agent 全生命周期管理、知识库（RAG）管理、Prompt 工程、模型与供应商管理、工具编排、对话日志分析等能力（其中对话日志分析等为平台规划能力，当前实现状态见 2.1 节与 6.8 节）。

项目采用**前后端分离**架构（非单体应用）：

- **前端**：React 19 + TypeScript + Vite 单页应用，**仅面向 PC 端**；不做鸿蒙 / Android / iOS / 微信小程序等移动端。
- **后端**：Python 3.13 + FastAPI（异步）+ SQLAlchemy 2.0 + Pydantic v2，位于根目录 `src/`。
- **数据库**：本地默认 SQLite（`sqlite+aiosqlite:///./chenguang.db`）；可选 MySQL（`mysql+asyncmy://...`）。
- **缓存**：本地默认 fakeredis（内存实现，接口与 Redis 一致）；可选真实 Redis（验证码存储等）。
- **对象存储**：MinIO（可选，用于知识库文档）。
- **数据库迁移**：Alembic。

### 2.1 当前开发状态（以代码为准）

| 层 / 模块 | 状态 |
|---|---|
| 后端 — RBAC 数据模型与管理接口（用户/角色/权限管理、分配角色/权限） | ✅ 已实现 |
| 后端 — 认证（验证码 + 密码 + JWT 登录） | ✅ 已实现（V2 要求增强：refresh token、`/auth/me`、401 语义；403 由授权需求定义） |
| 后端 — 授权（接口权限码校验） | ❌ 尚未落地（本期核心建设内容） |
| 后端 — 业务模块（provider / model / prompt / knowledge / tool / agent） | ✅ 已实现 |
| 后端 — 对话日志 / 数据统计 / API Key / 审计日志 / 告警规则 / 系统配置 | ❌ 未实现（仅前端页面与 Mock/API 封装） |
| 前端 — 页面 UI 与 Mock 数据 | ✅ 已实现（9 个静态原型见 `docs/ui/` + React 页面） |
| 前端 — 对接真实后端（认证、用户/角色/权限、业务模块页面） | ✅ 大部分已对接；`VITE_USE_MOCK=false` |
| 前端 — 权限感知（菜单/路由/按钮） | ❌ 仅 `AuthGuard` 判断是否有 token，本期按第 5 节 FR-RBAC-04 补齐 |

### 2.2 用户与角色

| 角色 | 说明 | 典型诉求 |
|---|---|---|
| 超级管理员 | `users.is_superuser = true`（如内置 `admin`） | 不受权限码限制，可管理全部功能 |
| 管理员（`admin` 角色） | 拥有全部 46 个权限码 | 管理用户、角色、权限及全部业务配置 |
| 运营人员（`operator` 角色） | 默认仅业务模块只读 + 3 个系统查看权限（共 10 码） | 查看与检索业务数据，不能增删改 |
| 自定义角色 | 管理员在"角色管理"中自由组合权限 | 按岗位定制 |

一个用户可拥有多个角色，其有效权限为所有角色权限的**并集**；平台不新增部门/岗位概念。

---

## 3. 目标与范围

### 3.1 目标（Goals）

- G1：平台所有受保护接口"未登录不可访问、无权限不可操作"，默认拒绝。
- G2：权限粒度到操作级（`<模块>:<动作>`），支持"能看不能改/能改不能删"等岗位差异。
- G3：管理员可在既有"用户/角色/权限"管理页面完成全部授权配置，权限变更**立即生效**。
- G4：登录态可自动续期（refresh token），access token 过期不打断正常操作。
- G5：前端用户看不到自己无权使用的菜单、路由与操作按钮。
- G6：既有功能回归不受影响（除认证失败状态码按标准修正外，接口路径与成功响应结构不变）。
- G7：维持既有平台能力基线：Agent、模型/供应商、Prompt、知识库、工具等管理功能持续可用。

### 3.2 非目标（Non-Goals）

- 不做注册、找回密码、修改密码、第三方/SSO 登录。
- 不做数据级/行级权限、字段级权限（如"只能看自己创建的 Agent"）。
- 不做服务端登出、强制下线、token 黑名单、refresh token 轮换与重放检测。
- 不做 API Key 鉴权、审计日志、登录日志持久化。
- 不做对话日志、数据统计、API Key 管理、告警规则、系统配置的后端实现与权限接入。
- 不实现智能助手任何具体功能。
- 不重做用户/角色/权限管理页面交互，仅在其上补权限控制与按需小修。
- 不做移动端（鸿蒙 / Android / iOS）与微信小程序。

### 3.3 反目标（Anti-Goals，出现即视为失败）

- 任何业务接口在不登录的情况下仍可读写数据。
- 权限只在前端做（隐藏按钮）而后端不校验。
- 权限变更后需要重新登录才生效（权限被写入 JWT 并依赖其过期）。
- 超管被自己的权限配置锁死，或平台不存在任何可管理权限的账号。
- 为做权限控制而大规模改动既有业务模块的 Service/Repository 逻辑或破坏现有成功响应格式。

---

## 4. 功能需求 — 认证（FR-AUTH）

### FR-AUTH-01 登录（保留既有并增强响应）

- `POST /api/v1/auth/login`，请求体 `{username, password, captcha_key, captcha_code}`。
- 流程：校验图形验证码（Redis/fakeredis，5 分钟有效）→ 查询用户 → 检查 `is_active` → bcrypt 校验密码 → 更新 `last_login` → 签发双令牌。
- 响应在保留 `access_token`、`token_type` 的基础上，新增 `refresh_token` 与 `expires_in`（秒，等于 access token 有效期）：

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

- 失败场景保持既有行为：验证码错误/过期、用户不存在、账号禁用、密码错误仍返回 **HTTP 200 + 既有业务码（10001–10004）** 与提示信息（登录页按表单错误展示，不触发刷新/跳转逻辑）。现有业务码对应：验证码不存在/已过期 = 10001、验证码错误 = 10002、用户不存在 = 10002（现有实现复用 10002）、密码错误 = 10003、用户已被禁用 = 10004；本期不调整这些业务码。

### FR-AUTH-02 令牌与刷新（新增）

- 两种 JWT：`access`（默认 30 分钟）与 `refresh`（默认 7 天，自登录时刻起算）；签名算法沿用现有实现的 HS256。
- 载荷通过 `type` 字段区分（`access` / `refresh`）；**access 令牌不能用于刷新，refresh 令牌不能用于访问业务接口**。
- `POST /api/v1/auth/refresh`，请求体 `{refresh_token}`，无需登录态与权限码：
  - 校验 refresh token 签名、类型、有效期，并确认用户仍存在且 `is_active = true`；
  - 成功返回新的 `access_token`、`token_type`、`expires_in`（refresh token 不变，不轮换）；
  - 失败（过期、非法、类型不对、用户禁用/不存在）返回 **HTTP 401**。
- 有效期与密钥通过配置管理：`JWT_SECRET_KEY`、`ACCESS_TOKEN_EXPIRE_MINUTES=30`、`REFRESH_TOKEN_EXPIRE_DAYS=7`（`.env` / `settings` 注入，不再硬编码在 `jwt_utils.py`）。
- 不做服务端登出与黑名单；退出登录由前端清除本地令牌完成。

### FR-AUTH-03 当前用户与有效权限（新增）

- `GET /api/v1/auth/me`（仅需登录，无权限码）返回用户信息、角色与有效权限码集合：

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

- `permissions` 为该用户全部角色所拥有权限码去重后的列表（无任何角色的超管返回空数组 `[]`，前端依据 `is_superuser` 放行）；超管判定以 `is_superuser` 为准。
- 既有 `GET /api/v1/users/me` 保留兼容。

### FR-AUTH-04 认证失败语义（修正）

- 访问受保护接口时：未携带 token、token 非法/过期、用户不存在/已禁用 → **HTTP 401**，body 为 `{code: 401, message: "...", data: null}`。
- 调 `/auth/refresh` 时：refresh token 无效/过期/类型不对、用户不存在/已禁用 → **HTTP 401**。
- 仅上述"访问受保护接口 / 刷新令牌"两类场景返回 HTTP 401；`/auth/login` 的登录失败维持 HTTP 200 + 业务码 10001–10004。
- 后端当前用 `BizException(401)` 返回 HTTP 200，需修正为真实 HTTP 状态码（仅认证/授权类异常改变 HTTP 状态码，其他业务异常保持 HTTP 200 + 业务码不变）。
- 前端 401 拦截必须**豁免** `/auth/login`、`/auth/refresh`、`/captcha` 路径，避免登录失败触发刷新或重定向循环。

### FR-AUTH-05 前端登录态与自动续期

- 登录成功：保存 `access_token` 与 `refresh_token`，并加载 `/auth/me` 缓存用户与权限到前端全局状态。
- 请求返回 HTTP 401 时：若本地存在 `refresh_token` 且本次请求尚未重试过，则**只发起一次**刷新请求（并发请求共享同一个刷新 Promise），拿到新 access token 后重放原请求一次；刷新失败（包括 `/auth/refresh` 自身返回 401 或网络失败）则清空全部本地登录态并跳转 `/login`。因 401 拦截豁免 `/auth/refresh`，刷新逻辑自身必须负责失败后的清理与跳转。
- 页面刷新/启动：有 token 时先拉取 `/auth/me` 恢复权限；期间受保护页面可展示加载态；`/auth/me` 返回 401 走上述刷新流程。
- 退出登录：清除 `access_token`、`refresh_token`、缓存的用户与权限，跳转 `/login`。
- 登录页验证码、错误提示保持现状。

---

## 5. 功能需求 — 授权 RBAC（FR-RBAC）

### FR-RBAC-01 权限模型与判定规则

- 沿用既有模型：`User M:N Role M:N Permission`（`user_roles`、`role_permissions`），权限用 `code` 字符串标识。
- **权限码格式**：`<模块>:<动作>`，全小写。
- **有效权限** = 用户所有角色的权限码并集。
- **通配**：拥有 `模块:*` 即拥有该模块全部动作权限（`agent:*` 覆盖 `agent:list/read/create/...`）。
- **超管豁免**：`user.is_superuser = true` 的用户通过任何权限校验（但仍必须已登录且账号启用）。
- **即时生效（后端）**：每次请求从数据库读取用户当前角色与权限，不把权限写入 JWT；管理员修改角色权限或用户角色后，下次请求即按新权限判定，无需重新登录。前端权限缓存于 `/auth/me` 响应，页面刷新或重新拉取 `/auth/me` 后更新菜单/按钮展示；缓存未更新期间的无权请求仍会被后端 403 拒绝，本期验收以页面刷新为准。
- **默认拒绝**：除 5.1 所列公开白名单与仅需登录接口外，所有 `/api/v1/**` 接口必须"登录 + 声明权限码"；新增接口未声明权限码视为配置缺陷（通过自动化测试/自检覆盖）。

### 5.1 公开接口白名单

| 接口 | 说明 |
|---|---|
| `GET /health` | 健康检查 |
| `GET /api/v1/captcha`、`POST /api/v1/captcha` | 获取/校验验证码（登录前使用） |
| `POST /api/v1/auth/login` | 登录 |
| `POST /api/v1/auth/refresh` | 刷新令牌 |

仅需登录、无需权限码：`GET /api/v1/auth/me`、`GET /api/v1/users/me`、`POST /api/v1/rbac/check`（权限自检，仅查询当前登录用户自身权限）、（前端）`/profile`、`/settings` 页面。

### 5.2 权限码目录与接口映射

采用操作级粒度（方案 B）：共 9 个模块、46 个权限码。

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
| knowledge | `knowledge:list` | `GET /knowledge-bases`、`GET /knowledge-bases/{kb_id}`、`GET /knowledge-bases/{kb_id}/documents`、`GET /knowledge-bases/{kb_id}/segments`、`GET /knowledge-bases/{kb_id}/documents/{doc_id}/segments` |
| | `knowledge:create` | `POST /knowledge-bases` |
| | `knowledge:update` | `PUT /knowledge-bases/{kb_id}`、`PUT /knowledge-bases/{kb_id}/config`、`PUT /knowledge-bases/{kb_id}/segments/{seg_id}` |
| | `knowledge:delete` | `DELETE /knowledge-bases/{kb_id}`、`DELETE /knowledge-bases/{kb_id}/documents/{doc_id}`、`DELETE /knowledge-bases/{kb_id}/segments/{seg_id}` |
| | `knowledge:upload` | `POST /knowledge-bases/{kb_id}/documents`、`POST /knowledge-bases/{kb_id}/documents/{doc_id}/retry` |
| | `knowledge:test` | `POST /knowledge-bases/{kb_id}/retrieval-test` |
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
- 接口路径前缀均为 `/api/v1`；`agent` 区分 `list`（列表）与 `read`（详情/版本），其余模块详情与列表统一归 `:list`。
- 演示/测试类操作独立成码（`provider:test`、`tool:test`、`knowledge:test`）；`/models/:id/test` 无对应后端测试接口（页面加载模型详情后以前端模拟对话交互），不设 `model:test` 权限码，页面守卫按 `model:list`。
- 启停、重试这类状态操作归入所属资源已定义的权限动作（Agent 启停 → `agent:publish`、工具启停 → `tool:update`、文档重试 → `knowledge:upload`），不单独设码。

### FR-RBAC-02 后端实施要求

- 提供统一 FastAPI 依赖（如 `require_permission("<code>")`），内部完成：解析并校验 access token → 查用户与角色权限 → 超管放行 → 匹配精确码或 `模块:*` 通配 → 通过返回 `User`。
- 每个受保护路由显式声明所需权限码；不存在"忘记加依赖也能访问"的默认开放路径。
- 无权限返回 **HTTP 403**，body `{code: 403, message: "无权限：<code>", data: null}`；未登录/令牌失败返回 HTTP 401（见 FR-AUTH-04）。
- 仅需登录的接口（`/auth/me`、`/users/me`）不带权限码，但同样执行登录态与账号启用校验（失败 401）。
- 权限校验不得改变各接口成功响应的结构；`get_current_user` 保留供仅需登录的接口使用。
- **超管保护**：系统必须始终至少保留一个可用的超级管理员（内置 `admin` 用户与 `admin` 角色在存在替代超管前不可删除、禁用或清空其权限）；具体拦截方式在实现阶段确定。

### FR-RBAC-03 初始权限与角色数据

- 全新库种子：`init_data.py` 权限种子为完整 46 项权限（含中文名称与描述，按模块归类）。
  - `admin` 角色：全部 46 项权限；
  - `operator` 角色：业务只读权限（provider/model/prompt/knowledge/tool/agent 的 `:list`，其中 agent 另含 `agent:read`）+ `user:list`、`role:list`、`permission:list`，共 10 项；不含任何写操作；
  - 内置 `admin` 用户保持 `is_superuser = true` 并绑定 `admin` 角色；
  - 全新库种子只创建 46 个具体权限码，不创建旧通配/遗留权限。
- **存量数据库升级**：`init_data.py` 仅在用户表为空时执行，需提供幂等权限同步逻辑（脚本或迁移）：
  1. **只增不删**：补充缺失的 46 个权限码；不删除既有权限行与角色授权（旧通配 `agent:*`、`model:*`、`prompt:*`、`knowledge:*`、`tool:*` 及 `user:update`、`role:assign` 保留；通配权限按 FR-RBAC-01 继续有效）。
  2. **内置 `admin` 角色**：补齐全部 46 个具体权限码（不回收已有授权）。
  3. **内置 `operator` 角色**：增量补齐默认只读权限（只添加缺失项，不移除管理员额外授予的权限）。
  4. **自定义角色与用户**：不做任何修改。
  5. 重复执行结果一致（幂等），不产生重复行。
- 前端"用户管理/角色管理/权限管理"页面保持现有 CRUD 能力，并随权限码目录更新而可正常选择权限。

### FR-RBAC-04 前端权限控制

- 登录后（或应用初始化 `/auth/me` 后）在前端全局状态中保存当前用户与有效权限，提供 `hasPermission(code)`：
  - `is_superuser === true` → 恒真；
  - 权限集合包含 `code`；
  - 权限集合包含 `<模块>:*`。
- **菜单**：侧边栏菜单项绑定权限码，无权限不渲染；某父级分组下所有子项均无权限时不渲染分组。
- **路由**：直接输入 URL 访问无权页面时重定向到统一"无权限"提示页（如 `/403`）或登录页（未登录时）；`/profile`、`/settings`、工作台 `/` 仅需登录。
- **按钮/操作**：按动作码隐藏无权限入口，覆盖"新建/编辑/删除/分配角色/分配权限/发布/回滚/上传文档/重试/测试/测试连接/启停/编辑分段"等。

菜单与权限码映射：

| 前端菜单 / 路由 | 所需权限 |
|---|---|
| 工作台 `/`、`/profile`、`/settings` | 仅需登录 |
| Agent 管理 `/agents` | `agent:list`（"新建"按钮需 `agent:create`） |
| Agent 子页 `/agents/create`、`/agents/:id/edit` | `agent:create` / `agent:update` |
| Agent 子页 `/agents/:id`、`/agents/:id/versions`、`/agents/:id/test`、`/agents/:id/monitor` | `agent:read`（测试/监控页当前为纯前端 Mock，不单独设码） |
| 模型管理 `/models`、`/models/create`、`/models/:id/edit` | `model:list` / `model:create` / `model:update` |
| 模型测试 `/models/:id/test` | `model:list` |
| 模型供应商 `/models/providers` | `provider:list`（其余动作对应 `provider:create/update/delete/test`） |
| Prompt 管理 `/prompts`、`/prompts/create`、`/prompts/:id/edit`、`/prompts/:id/versions` | `prompt:list` / `prompt:create` / `prompt:update` / `prompt:list` |
| 知识库 `/knowledge`、`/knowledge/create`、`/knowledge/:id`（含子页） | `knowledge:list` / `knowledge:create` / `knowledge:list`；`/knowledge/:id/test`→`knowledge:test`；其余动作对应 `knowledge:update/delete/upload` |
| 工具管理 `/tools`、`/tools/create`、`/tools/:id` | `tool:list` / `tool:create` / `tool:list`；其余动作对应 `tool:update/delete/test` |
| 系统管理 › 用户管理 `/system/users` | `user:list`（分配角色需 `user:assign-role`，创建/删除需 `user:create`/`user:delete`） |
| 系统管理 › 角色管理 `/system/roles` | `role:list`（创建/编辑/删除/分配权限需 `role:create/update/delete/assign-permission`） |
| 系统管理 › 权限管理 `/system/permissions` | `permission:list`（创建/编辑/删除需 `permission:create/update/delete`） |
| 对话日志 `/conversations`、数据统计 `/analytics`、API 密钥 `/system/api-keys`、审计日志 `/system/audit`、告警规则 `/system/alerts`、系统配置 `/system/settings` | 后端模块尚未实现，本期不绑定权限码，登录用户保持可见 |

- 无权限反馈：按钮隐藏后若仍收到 HTTP 403，前端提示"无权限执行此操作"（toast/提示条），不清空登录态、不跳转登录页。
- 权限刷新：前端缓存的用户与权限来自 `/auth/me`；页面刷新或重新拉取 `/auth/me` 后菜单/按钮按新权限重新渲染；本期不做免刷新的实时推送。

---

## 6. 功能需求 — 既有业务功能基线

以下模块后端已实现并接入既有前端，是 V3 全量 PRD 的基线能力；本期不改变其业务逻辑与成功响应结构，仅纳入权限保护（见 5.2 权限码目录）与回归范围。

### 6.1 验证码与用户管理（user / captcha）

- 验证码：`GET /api/v1/captcha` 生成 4 位随机字符（将易混淆字符 0/1/5 替换为 O/I/S）+ UUID key，存入 Redis/fakeredis（`captcha:{uuid}`，5 分钟过期），返回 base64 图片 + key；`POST /api/v1/captcha` 校验验证码（成功即删除该验证码，一次性使用；不存在/过期业务码 10001，错误 10002）。
- 用户：`POST /users` 创建；`GET /users/search` 分页搜索；`GET /users/me` 当前登录用户；`GET /users` 列表；`GET /users/{user_id}` 详情（含角色）；`GET /users/{user_id}/roles` 查看角色；`PUT /users/{user_id}/roles` 分配角色；`DELETE /users/{user_id}` 删除。当前无更新用户接口。
- 用户字段：`username`、`email`、`hashed_password`、`is_active`、`is_superuser`、`last_login`、`roles`（M:N）。

### 6.2 角色与权限管理（role / permission）

- 角色：`GET /roles/search`、`POST /roles`、`GET /roles/{id}`、`GET /roles/`、`PUT /roles/{id}`、`DELETE /roles/{id}`、`PUT /roles/{id}/permissions`（分配权限）；字段 `code`、`name`、`description`、`permissions`（M:N）。
- 权限：`GET /permissions/search`、`GET /permissions/{id}`、`GET /permissions/`、`POST /permissions`、`PUT /permissions/{id}`、`DELETE /permissions/{id}`；字段 `code`、`name`、`description`。
- 前端均有对应管理页面（含分页、搜索、创建/编辑/删除弹窗、分配角色/权限）。

### 6.3 模型供应商与模型管理（provider / model）

- 供应商（`/api/v1/providers`）：CRUD + `POST /providers/{id}/test` 测试连接；字段含 `name`、`type`、`status`、`endpoint`、`api_key`、`description`。
- 模型（`/api/v1/models`）：CRUD；字段含 `name`、`model_id`（唯一）、`provider_id`、`capabilities`、`context_length`、`status`、`input_price`、`output_price`、`currency`、`is_default`、`description`。前端另有模型测试页/供应商页。

### 6.4 Prompt 管理（prompt）

- `/api/v1/prompts`：CRUD、`POST /{id}/publish` 发布新版本、`GET /{id}/versions` 版本列表、`POST /{id}/rollback` 回滚；字段含 `name`、`description`、`category`、`tags`(JSON)、`content`、`variables`(JSON)、`version`、`status`、`created_by` 与版本表 `prompt_versions`。

### 6.5 知识库管理（knowledge）

- `/api/v1/knowledge-bases`：CRUD、配置更新 `PUT /{kb_id}/config`、文档上传 `POST /{kb_id}/documents`、文档列表/删除/重试、分段列表/编辑/删除、检索测试 `POST /{kb_id}/retrieval-test`。
- 字段含分段策略（`chunk_method`/`chunk_size`/`chunk_overlap`）与检索策略（`retrieval_strategy`/`top_k`/`similarity_threshold`）、`embedding_model`；文档记录 `minio_path`；MinIO 未启动时应用仍可启动，但文档上传/删除不可用；上传凭证当前已挂 `get_current_user`。

### 6.6 工具管理（tool）

- `/api/v1/tools`：CRUD、`POST /{id}/enable`、`POST /{id}/disable`、`POST /{id}/test`；字段含 `name`（唯一）、`description`、`type`（builtin/http_api/custom_function）、`status`、`config`(JSON)、`function_definition`(JSON)、`call_count_7d`、`success_rate`、`avg_latency`、`created_by`。

### 6.7 Agent 管理（agent）

- `/api/v1/agents`：CRUD、`POST /{id}/start`、`POST /{id}/stop`、`POST /{id}/publish`、`GET /{id}/versions`、`POST /{id}/rollback`；字段含 `name`、`description`、`type`（conversation/tool/analysis/creative/workflow）、`status`、`model_id`、`config`(JSON)、`success_rate`、`call_count_7d`、`version`、`created_by`；版本快照表 `agent_versions`（`config`、`changelog`、`is_current`、`published_by`、`published_at`）。

### 6.8 前端已有页面（不涉及本期新后端）

- 工作台（Dashboard）、个人中心（Profile）、系统设置（Settings）页面已实现；数据来自前端 Mock/API 服务层。
- **对话日志、数据统计、API 密钥、审计日志、告警规则、系统配置**：前端页面、类型定义与 Mock/API 封装已存在，后端对应模块尚未实现，属于后续版本范围，本期不做后端与权限接入。
- **前端后续完善项（承接 V1 待办）**：表单校验集成 React Hook Form + Zod；图表集成 Recharts 展示趋势图。
- 前端原型页面位于 `docs/ui/v1_dashboard.html`～`v9_system.html`，设计说明见 `docs/design/ui/ChenguangAgentDesign.md`。

---

## 7. 功能需求 — 智能助手（Roadmap 占位，本期不实现）

> 2026-12-22 更新：智能助手 MVP 已作为增量实现，需求见 [ASSISTANT_MVP_PRD.md](ASSISTANT_MVP_PRD.md)；本节保留 RBAC 阶段的范围声明。

- **目标方向**：在平台内提供一个对话式智能助手入口，辅助用户完成平台内操作或问答（具体场景、交互形态、是否接入哪些模型/知识库均待定）。
- **本期约束**：不设计、不开发、不新增数据表、不在前端放置入口。
- **预留**：后续实现时权限码命名空间使用 `assistant:*`，数据表和接口设计在下一次需求对齐时确定。
- **上线前置**：待 RBAC 模块验收通过后单独立项。

---

## 8. 数据模型

### 8.1 概念关系

```
Users ──M:N──> Roles ──M:N──> Permissions
       (user_roles)     (role_permissions)

ModelProviders 1──N Models 1──N Agents（agents.model_id 可空，SET NULL）──1:N──> AgentVersions
Prompts 1──N PromptVersions
KnowledgeBases 1──N Documents 1──N Segments（Segments 同时关联 KnowledgeBase）
Tools（独立）
```

共 15 张表：13 个业务/权限实体继承 `BaseModel`（`id` 自增主键，MySQL `BIGINT` / SQLite `INTEGER` variant；`created_at`、`updated_at`）；`user_roles`、`role_permissions` 为复合主键关联表（无审计字段）。

### 8.2 RBAC 表

| 表名 | 关键字段 |
|---|---|
| `users` | `username`(唯一,索引)、`email`(唯一,索引)、`hashed_password`、`is_active`、`is_superuser`、`last_login`、`roles`(M:N, selectin) |
| `roles` | `code`(唯一)、`name`、`description`、`permissions`(M:N, selectin) |
| `permissions` | `code`(唯一)、`name`、`description` |
| `user_roles` | `user_id`+`role_id` 复合主键；外键均 ON DELETE CASCADE |
| `role_permissions` | `role_id`+`permission_id` 复合主键；外键均 ON DELETE CASCADE |

### 8.3 业务表（已实现）

| 表名 | 关键字段与关系 |
|---|---|
| `model_providers` | `name`、`type`、`status`、`endpoint`、`api_key`、`description` |
| `models` | `name`、`model_id`(唯一)、`provider_id`→model_providers(CASCADE)、`capabilities`、`context_length`、`status`、`input_price`、`output_price`、`currency`、`is_default`、`description` |
| `prompts` | `name`、`description`、`category`、`tags`(JSON)、`content`、`variables`(JSON)、`version`、`status`、`created_by`；一对多 `prompt_versions` |
| `prompt_versions` | `prompt_id`→prompts(CASCADE)、`version`、`content`、`changelog`、`is_current`、`published_by`、`published_at` |
| `knowledge_bases` | `name`、`description`、`status`、`document_count`、`segment_count`、`embedding_model`、`chunk_method`、`chunk_size`、`chunk_overlap`、`retrieval_strategy`、`top_k`、`similarity_threshold`、`created_by`；一对多 `documents` |
| `documents` | `knowledge_base_id`→knowledge_bases(CASCADE)、`file_name`、`file_type`、`file_size`、`minio_path`、`status`、`segment_count`、`word_count`、`error_message`、`uploaded_by`、`processed_at`；一对多 `segments` |
| `segments` | `knowledge_base_id`→knowledge_bases(CASCADE)、`document_id`→documents(CASCADE)、`position`、`content`、`word_count`、`token_count`、`hit_count` |
| `tools` | `name`(唯一)、`description`、`type`、`status`、`config`(JSON)、`function_definition`(JSON)、`call_count_7d`、`success_rate`、`avg_latency`、`created_by` |
| `agents` | `name`、`description`、`type`、`status`、`model_id`→models(SET NULL)、`config`(JSON)、`success_rate`、`call_count_7d`、`version`、`created_by`；一对多 `agent_versions` |
| `agent_versions` | `agent_id`→agents(CASCADE)、`version`、`config`(JSON)、`changelog`、`is_current`、`published_by`、`published_at` |

### 8.4 前端类型与数据服务

前端 `app/src/services/` 采用"Mock/API 无缝切换"：`services/config.ts` 导出 `USE_MOCK`（`VITE_USE_MOCK !== 'false'`）与 `API_BASE`（代码默认 `http://localhost:8080/api`）；当前 `app/.env.local` 将 `VITE_USE_MOCK` 设为 `false`、`VITE_API_BASE` 设为 `http://localhost:8080/api/v1`，因此本地实际请求基址为 `/api/v1`（本文档所列接口均以 `/api/v1` 为前缀）。每个模块通过 `services/<module>.ts` 导出 `USE_MOCK ? mock : api`。前端类型定义覆盖 Agent、Model、Prompt、Knowledge、Tool、Conversation、Analytics、System 等。`services/api/client.ts` 自动注入 `Authorization: Bearer <token>`、401 跳转 `/login`、统一解析 `data` 字段并抛出业务错误码（本期按 FR-AUTH-05/FR-RBAC-04 改造为 401 刷新重试与权限控制）。

### 8.5 本期数据变更声明

- 数据库表结构本期无需变更（refresh token 为无状态 JWT，不建表不加字段）。
- 仅调整权限种子与角色默认授权数据（见 FR-RBAC-03）。

---

## 9. 前端页面与路由

路由定义（`app/src/App.tsx`）：

```
/login                                   → Login（独立页面）
/                                        → AuthGuard + DashboardLayout
  ├── /                                  → Dashboard
  ├── /profile, /settings                → Profile / Settings
  ├── /403                               → Forbidden（无权限提示页，本期新增）
  ├── /agents（/create、/:id、/:id/edit、/:id/test、/:id/versions、/:id/monitor）
  ├── /models（/create、/:id/edit、/:id/test、/providers）
  ├── /prompts（/create、/:id/edit、/:id/versions）
  ├── /knowledge（/create、/:id、/:id/documents、/:id/segments、/:id/test）
  ├── /tools（/create、/:id）
  ├── /conversations（/:id）
  ├── /analytics（/costs、/evaluation）
  └── /system（/users、/roles、/permissions、/api-keys、/audit、/alerts、/settings）
```

布局（`layouts/DashboardLayout.tsx`）：左侧固定侧边栏（导航菜单 + 系统管理子菜单 + 侧栏底部用户信息/头像下拉：个人资料/账户设置/退出登录）、顶部面包屑、内容区 `<Outlet />`。认证相关组件：`components/AuthGuard.tsx`（当前判断 localStorage 是否有 token，本期补齐权限守卫与 403 页面）、`services/api/client.ts` 导出的 `tokenStorage`、登录页 `pages/Login.tsx`。前端路由权限映射见 FR-RBAC-04。

---

## 10. 后端架构、接口规范与开发约定

### 10.1 分层与模块

有数据表的业务/RBAC 模块（user/role/permission/provider/model/prompt/knowledge/tool/agent）统一五件套：`api.py`（路由/依赖注入）→ `service.py`（业务逻辑）→ `repository.py`（继承 `BaseRepository[T]`，提供 CRUD + `get_page(offset, limit, keyword, search_fields)`）→ `model.py`（继承 `BaseModel`）→ `schema.py`（Pydantic 请求/响应）；`auth`、`captcha` 无自有数据表，仅 `api.py`/`schema.py`/`service.py` 三件。模块清单：`auth`、`captcha`、`user`、`role`、`permission`、`provider`、`model`、`prompt`、`knowledge`、`tool`、`agent`；全部挂载 `/api/v1` 前缀。核心基础设施：`core/config.py`（pydantic-settings，`get_settings()` 为 `lru_cache` 单例）、`core/deps.py`（`get_current_user`、`PageParams`，并重新导出 `get_db`）、`core/exceptions.py`（`BizException` + 全局异常处理）、`core/base_schema.py`（`ResponseSchema`、`PageResult`）、`infra/database.py`（SQLAlchemy async 引擎、会话与 `get_db`）、`infra/redis_cache.py`、`infra/minio_client.py`、`middlewares/logging.py`、`utils/jwt_utils.py`、`utils/password_utils.py`。核心目录：`src/`（后端）、`app/`（前端）、`alembic/`（迁移）、`docs/`（需求与设计文档）、`test/`（后端测试）、`start.bat` / `bootstrap_db.py` / `init_data.py`（启动与初始化脚本）。

### 10.2 接口响应与错误规范

- 统一响应：`{"code": 200, "message": "success", "data": ...}`；分页：`data: {items, total, page, page_size}`。
- 业务异常：`raise BizException(code, message)`，默认返回 HTTP 200 + `{code, message, data: null}`。
- **本期修正**：认证失败（受保护接口 401、刷新失败 401）与授权失败（403）使用真实 HTTP 状态码，body 仍为 `{code, message, data: null}`；登录失败保持 HTTP 200 + 业务码 10001–10004；其余业务异常保持 HTTP 200 + 业务码。
- 健康检查**例外**：`GET /health` 不包裹 `ResponseSchema`，直接返回 `{"status": "ok"}`。

### 10.3 认证机制总览

- 登录：`POST /api/v1/auth/login`（验证码 + 密码 + JWT 双令牌，见 4 节）。
- 接口鉴权：`Authorization: Bearer <access_token>`；认证依赖 `get_current_user` 校验 access token、用户存在且启用；授权依赖 `require_permission(code)` 在认证基础上校验权限码/通配/超管。
- 配置：JWT 密钥与有效期经 `.env`/`Settings` 注入；移除日志中打印 token/验证码的调试输出；密码继续 bcrypt。

### 10.4 开发约定

- 新增后端模块标准步骤：创建 `src/modules/<name>/{model,schema,repository,service,api}.py` → 在 `src/main.py` 注册路由 → 在 `alembic/env.py` 导入模型 → 生成并执行迁移。
- 新增前端页面/服务标准步骤：页面组件放 `app/src/pages/<module>/` → `App.tsx` 加路由 → `services/types/` 定义类型 → `services/mock/` 与 `services/api/` 实现 → `services/<module>.ts` 切换导出。
- 文件命名：页面组件 PascalCase、服务/类型 camelCase；路径别名 `@/` → `app/src/`；后端遵循 PEP 8/类型提示，前端 TypeScript 严格模式。

---

## 11. 环境搭建与依赖

### 11.1 本地开发

后端：`conda create -n chenguang python=3.13` → `pip install -r requirements.txt` → 复制 `.env.example` 为 `.env` → `alembic upgrade head`（或 `python bootstrap_db.py`）→ `uvicorn src.main:app --port 8080 --reload`。前端：`cd app && npm install && npm run dev`（端口 5173；代码默认 Mock 模式，无 `.env.local` 时生效；当前 `app/.env.local` 设为 `VITE_USE_MOCK=false`，实际连接真实后端）。一键启动：`start.bat`（必须保持 **GBK 编码 + CRLF 换行**）。演示数据：`init_data.py`（仅在用户表为空时初始化），演示账号 `admin` / `123456`。可选基础设施：`docker compose -f docker/docker-compose.yaml up -d`（MySQL/Redis/MinIO）。

后端主要配置项（`.env` 经 `BaseSettings` 加载，`get_settings()` 为 `lru_cache` 单例）：

| 配置项 | 说明 |
|---|---|
| `APP_NAME` / `APP_ENV` / `APP_DEBUG` | 应用名称、环境、调试开关 |
| `DB_HOST` / `DB_PORT` / `DB_USER` / `DB_PASSWORD` / `DB_NAME` | MySQL 连接参数（本地默认 SQLite 时由 `config.py:DATABASE_URL` 固定使用 `sqlite+aiosqlite:///./chenguang.db`） |
| `REDIS_HOST` / `REDIS_PORT` / `REDIS_PASSWORD` / `REDIS_DB` | Redis 连接参数（本地默认使用 fakeredis 内存实现） |
| `MINIO_*` | MinIO 连接参数（未启动时应用仍可启动，但知识库文档上传/删除不可用） |
| `LOG_LEVEL` / `LOG_DIR` | 日志级别与目录 |
| `JWT_SECRET_KEY` / `ACCESS_TOKEN_EXPIRE_MINUTES=30` / `REFRESH_TOKEN_EXPIRE_DAYS=7` | 本期新增的 JWT 配置 |

### 11.2 关键依赖

后端：fastapi、uvicorn、sqlalchemy、asyncmy、aiosqlite、alembic、pydantic/pydantic-settings、redis、fakeredis、PyJWT、bcrypt、captcha + pillow、minio、loguru。前端：react 19、react-dom、react-router-dom v7、radix-ui、tailwindcss v4、lucide-react、class-variance-authority、clsx、tailwind-merge、vite 7、typescript 5.9。

---

## 12. 非功能需求

- **安全**：JWT 密钥与有效期迁入配置（不硬编码）；不打印 token/验证码到日志；密码 bcrypt；refresh token 存 localStorage 为已知风险（后续可升级 HttpOnly Cookie）；localStorage 中 access/refresh 双 token 退出时清除。
- **性能**：权限校验每次请求读库（角色/权限 `selectin` 加载），单用户权限量级小；前端登录态缓存用户与权限，页面刷新时重新拉取。
- **兼容性**：既有接口路径、成功响应结构、异常业务码（除认证/授权状态码）保持兼容；登录响应只增字段；数据库表结构不变。
- **可维护性**：沿用模块五件套、统一响应/异常/依赖注入规范；前端服务层 Mock/API 切换不变。
- **可访问性（前端原型）**：正文对比度达到 WCAG AA（≥ 4.5:1）、语义化标签、`prefers-reduced-motion` 降级。
- **测试**：后端使用 pytest + pytest-asyncio，覆盖认证与授权用例；前端暂无测试运行器，以 `npm run lint` / `npm run build` 与手工验收为准。

---

## 13. 技术方案与取舍记录

### 13.1 权限粒度（选择 B）

| 方案 | 描述 | 取舍 |
|---|---|---|
| A 模块级 | 每模块一个权限码 | 约 10 个，无法区分"只看"与"能删" |
| **B 操作级（已选）** | `<模块>:<动作>`，46 个权限码，支持 `模块:*` 通配与超管豁免 | 精确匹配岗位差异与前端按钮；种子数据重排，工作量中等 |
| C 读写二分 | 每模块 `:read`/`:write` | 约 20 个，敏感操作与普通编辑同权 |

### 13.2 认证深度（选择 2）

| 方案 | 描述 | 取舍 |
|---|---|---|
| 1 维持现状 | 仅 30 分钟单 token | 最省；频繁掉线，无续期 |
| **2 刷新 token（已选）** | 短时效 access + 长效 refresh，前端自动续期 | 体验好；无服务端登出/黑名单 |
| 3 完整会话管理 | 刷新 token + 服务端登出/踢下线 + 改密作废 | 最完整，需 Redis 黑名单与额外接口，超出本期需要 |

### 13.3 其他设计决策

- 权限校验采用 FastAPI 依赖注入 `require_permission(code)`（显式挂在路由，与现有 `Depends` 风格一致），而非全局中间件。
- 刷新 token 为无状态 JWT（含 `type=refresh`），不入库、不入 Redis；无法单独吊销，符合方案 2 边界。
- 前端 access/refresh 均存 localStorage（沿用 `tokenStorage`）；接受 XSS 风险并记录，后续可升级 HttpOnly Cookie。
- 权限数据通过登录后 `GET /auth/me` 获取，不写入 JWT，保证权限变更即时生效且避免 JWT 膨胀。
- 认证/授权失败使用真实 HTTP 401/403；其余 `BizException` 保持 HTTP 200 + 业务码。
- 除 agent 外，`:list` 同时覆盖列表与详情查看；agent 将详情与版本列表独立为 `agent:read`。

---

## 14. 约束与依赖

- **架构约束**：前后端分离；PC 端 React 生态；后端 Python + FastAPI + SQLAlchemy + Pydantic。
- **技术栈约束**：前端 React 19 / TypeScript 严格模式 / Vite 7 / React Router v7，无全局状态库（权限状态用 Context/Hook）；后端 Python 3.13 / FastAPI / SQLAlchemy 2.0 async / Pydantic v2 / Alembic；本地默认 SQLite + fakeredis。
- **兼容性约束**：表结构本期不变；既有接口路径与成功响应不变。
- **运行约束**：`start.bat` 必须保持 GBK + CRLF；CORS 允许 `http://localhost:3000`、`http://localhost:5173`。

---

## 15. 验收标准

### 15.1 认证

- [ ] 正确验证码与账号密码调用 `/auth/login`，返回 `access_token`、`refresh_token`、`token_type`、`expires_in`。
- [ ] access token 过期后，用 refresh token 调 `/auth/refresh` 返回新 access token，原 refresh token 仍可继续使用直至 7 天到期。
- [ ] 用 refresh token 访问业务接口被拒（401）；用 access token 调 `/auth/refresh` 被拒（401）。
- [ ] 用户被禁用或删除后，其 refresh token 刷新失败（401），access token 访问业务接口也失败（401）。
- [ ] 未带 token 访问任意受保护接口返回 HTTP 401；失败响应 body 含 `code`/`message`/`data`。
- [ ] 前端同时发出多个请求遇到 access 过期，只触发一次刷新，全部请求最终成功。
- [ ] 登出后本地两个 token 均被清除，再访问受保护页面跳转 `/login`。

### 15.2 授权

- [ ] 以无任何权限的普通用户访问 `GET /api/v1/agents` 返回 HTTP 403；分配 `agent:list` 后同一 token 不重新登录再次访问返回 200。
- [ ] 拥有 `agent:*` 的用户可执行 agent 的全部动作；仅拥有 `agent:list` 的用户只能调用 `GET /agents`，调用 `GET /agents/{id}` 或 `POST /agents` 均返回 403；追加 `agent:read` 后可访问详情与版本列表。
- [ ] `is_superuser=true` 且无任何角色的用户可访问所有受保护接口。
- [ ] 46 个权限码全部落在至少一个接口上；除白名单与仅登录接口外，不存在无权限码声明的接口（自动化覆盖检查通过）。
- [ ] `operator` 角色账号登录后：业务模块菜单可见、无写操作按钮；直接访问 `/agents/create` 被重定向到无权限提示页；调用写接口返回 403 且页面提示无权限、不掉登录态。
- [ ] `admin` 账号可完成用户、角色、权限的全部管理操作，菜单全部可见。
- [ ] 在角色管理页给某用户角色增/减权限后，该用户页面刷新即看到菜单与按钮变化。
- [ ] 既有业务功能（Agent/模型/Prompt/知识库/工具/用户/角色/权限的增删改查与上传、检索测试等）回归全部通过。

### 15.3 数据与初始化

- [ ] 全新数据库执行初始化后，`permissions` 表含 46 项权限，`admin`/`operator` 权限分配符合 FR-RBAC-03。
- [ ] 存量数据库执行权限同步后，权限目录补齐，重复执行结果一致（幂等），已有用户与自定义角色权限不丢失。
- [ ] 智能助手在界面、路由、接口、数据库中均无本期新增实现。

---

## 16. 影响范围与实施路线

- **后端**：`src/core/deps.py`（权限依赖）、`src/core/exceptions.py`（HTTP 401/403）、`src/core/config.py`（JWT 配置）、`src/utils/jwt_utils.py`（双令牌/类型校验）、`src/modules/auth/*`（登录响应、refresh、me）、`src/modules/*/api.py`（全部路由挂权限依赖）、`init_data.py`（权限种子、角色默认权限与存量同步）；`alembic/` 预计无结构迁移。
- **前端**：`app/src/services/api/client.ts`（自动刷新与重试）、`app/src/services/api/auth.ts`、`app/src/services/auth.ts`、`app/src/services/mock/auth.ts`、权限 Context/Hook 与 403 页面、`components/AuthGuard.tsx`、`layouts/DashboardLayout.tsx`（菜单过滤）、`App.tsx`、`pages/**`（按钮权限）。
- **文档**：本 PRD；如改动开发约定，同步 `CLAUDE.md` / `AGENTS.md`。
- **实施顺序建议**：后端认证令牌与 `/auth/me` → 后端权限依赖与 46 码路由挂载 → 种子/存量同步 → 前端认证续期与权限上下文 → 菜单/路由/按钮控制 → 回归与验收。

---

## 17. 待确认 / 开放问题

| # | 问题 | 当前处理（默认可挑战） |
|---|---|---|
| 1 | 种子中历史权限 `user:update`、`role:assign` 无对应接口 | 已定：存量库保留不删、不参与新目录匹配（`role:assign` 为 `role:assign-permission` 的历史名称），全新种子不创建；管理员可自行清理 |
| 2 | 对话日志/数据统计等无后端模块的菜单是否隐藏 | 本期保持登录可见，不做权限绑定 |
| 3 | `agent` 的 `:read` 是否与其他模块统一为 `:list` 覆盖详情 | 本期按目录保留 `agent:read` |
| 4 | LocalStorage 存 refresh token 的 XSS 风险 | 接受，记录为已知限制；后续可升级为 HttpOnly Cookie |
| 5 | 登录/验证码业务码中 `10002` 被"验证码错误"与"用户不存在"复用 | 保持现状不改动业务码；后续版本可统一梳理错误码 |
| 6 | 存量权限同步采用脚本还是 Alembic 数据迁移及接入启动流程 | 由后续实现计划确定，需满足幂等与只增不删规则 |

---

## 18. 评审与变更记录

### 18.1 评审记录

- V2 第一轮内部审查（2026-12-17）：独立审查者按"能否据此排实现计划"检查，4 项发现已在 V2 中修订（operator 存量补齐、登录失败状态码、旧权限保留、前端子路由守卫）。
- V2 第二轮需求方人工审查（2026-12-17）：已通过。
- V3 合集整理（2026-12-18）：整合 V1 + V2；已完成无上下文读者测试并据反馈修订；待双审查体（AI-Review-Agent、My-Review-Agent）审核。

### 18.2 变更记录

| 日期 | 版本 | 变更 |
|---|---|---|
| 2026-09-28 | V1 | `docs/PROJECT_SPEC.md` 初版项目说明书 |
| 2026-12-17 | V2.0 | 增量 PRD：基于代码现状校准基线；新增 RBAC 模块需求（认证增强 + 授权落地）；新增智能助手占位；补充技术取舍、验收标准与影响范围；完成内部审查并修订 |
| 2026-12-18 | V3.0 | 整合 V1 全貌与 V2 增量，形成自包含全量 PRD：补充当前开发状态、既有业务功能基线、15 表数据模型、完整前端路由与后端接口规范、环境与依赖、非功能需求与实施路线 |

---

## 附录：相关文档索引

| 文档 | 路径 | 说明 |
|---|---|---|
| 项目说明书 V1 | `docs/PROJECT_SPEC.md` | 初版技术全貌（部分内容已被本 PRD 校准） |
| 增量 PRD V2 | `docs/prd/PROJECT_SPEC_V2.md` | RBAC 增量需求与评审记录 |
| 全量 PRD V3 | `docs/prd/PROJECT_SPEC_V3.md` | 本文档 |
| 架构 / UI / 数据库计划书 | `docs/design/plans/architecture-plan.md`、`ui-design-plan.md`、`database-design-plan.md` | 架构、UI、数据库三份分模块计划书 |
| 静态页面原型 | `docs/ui/v1_dashboard.html`～`v9_system.html`、`docs/ui/ChenguangAgentPrototype.json` | 页面设计原型 |
| 原型设计说明 | `docs/design/ui/ChenguangAgentDesign.md` | 设计原则与交互说明 |
| 前端模块设计文档 | `app/docs/00-架构总览.md`～`10-API接口规范.md` | 前端各模块详细设计 |
| OpenAPI 描述 | `docs/openapi.json` | 早期接口定义（业务模块接口未完整覆盖） |
