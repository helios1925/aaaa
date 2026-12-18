# 架构设计 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 为「辰光 Agent 平台 + RBAC V2」产出一套完整的架构设计文档（本文档只产出设计文档，不编写业务代码）。

**Architecture:** 已确定为前后端分离架构：PC 端 React 单页应用（SPA）通过 HTTP/JSON 调用 Python FastAPI 后端；后端沿用模块五件套分层（api / service / repository / model / schema），认证与授权作为横切能力放在 `core/` 与 `utils/`；数据库本地默认 SQLite、缓存默认 fakeredis，可切换 MySQL / Redis / MinIO。

**Tech Stack:** 前端 React 19 + TypeScript + Vite + React Router v7 + Tailwind CSS v4；后端 Python 3.13 + FastAPI + SQLAlchemy 2.0（async）+ Pydantic v2 + Alembic + PyJWT + bcrypt；数据库 SQLite（本地）/ MySQL（可选）；缓存 fakeredis（本地）/ Redis（可选）；对象存储 MinIO（可选）。

**Spec:** `docs/prd/PROJECT_SPEC_V2.md`

## Global Constraints

- 架构风格固定为**前后端分离**，不是单体应用；前端仅面向 **PC 端 React 生态**，不做鸿蒙 / Android / iOS / 微信小程序。
- 后端技术栈固定：**Python + FastAPI + SQLAlchemy + Pydantic**。
- 本期范围仅 RBAC（认证增强 + 授权落地）；智能助手仅占位，架构文档中不得为其设计接口、数据表或页面。
- 权限模型固定：`User M:N Role M:N Permission`，9 个模块共 46 个权限码，格式 `<模块>:<动作>`，支持 `模块:*` 通配与 `is_superuser` 豁免，权限变更即时生效。
- 认证固定采用「短时效 access token（30 分钟）+ 长效 refresh token（7 天，不轮换，无服务端黑名单）」；登录失败返回 HTTP 200 + 业务码 10001–10004；受保护接口未认证返回 HTTP 401，无权限返回 HTTP 403。
- 数据库表结构本期无需变更；既有接口路径与成功响应结构不变。
- 本计划内所有产物均为 **Markdown 设计文档**，不写任何业务代码、配置代码或脚本代码。
- 文档语言为中文；图表使用 Mermaid；文件名和路径按各任务 Files 区块执行。
- 各任务步骤不单独执行 `git commit`；全部产物完成后统一按项目规则触发 `rongchuang-review-commit-push`（双审查体并行审核 → 用户指定 commit 消息 → 仅提交本次产物 → push 到 `github` 远程）。

## Review Focus

- 认证失败语义混淆（登录失败 200+业务码 vs 受保护接口/刷新失败 401）：会在 Task 2 的「错误响应矩阵」中逐项列出并由 Step 校验覆盖。
- refresh token 误当 access token 使用或反之：会在 Task 2 的「令牌校验流程」中明确 `type` 校验，并在校验清单中检查。
- 权限通配与超管豁免规则遗漏（`模块:*`、`is_superuser`、角色并集、即时生效）：会在 Task 2 的「授权判定流程」中逐条列出并检查。
- 前端自动续期的并发刷新与认证路径豁免（避免刷新风暴/死循环）：会在 Task 3 的「前端令牌刷新时序」中明确单飞 Promise 与豁免路径并检查。
- 文档与 PRD 漂移（权限码数量 46、9 个模块、接口清单、非目标边界）：会在 Task 4 的一致性核对中逐项对照 PRD。

---

### Task 1: 架构总览与系统上下文

**Files:**
- Create: `docs/design/architecture/overview.md`

**Interfaces:**
- Consumes: `docs/prd/PROJECT_SPEC_V2.md` 第 1、2、5、6 节
- Produces: `docs/design/architecture/overview.md`（供 Task 2/3/4 引用；其他文档以其中术语与边界为准）

- [ ] **Step 1: 创建文档骨架**

在 `docs/design/architecture/overview.md` 写入标题与固定章节：`# 辰光 Agent 平台架构总览`、`## 1. 背景与目标`、`## 2. 架构风格与边界`、`## 3. 系统上下文图`、`## 4. 容器图`、`## 5. 非功能约束`、`## 6. 术语表`。

- [ ] **Step 2: 填写背景、架构风格与边界**

写清：系统定位（企业级 AI Agent 管理平台）；本期范围（RBAC 认证增强 + 授权落地）；明确排除项（移动端/小程序、智能助手具体设计、对话日志/数据统计/API Key/审计日志/告警/系统配置后端、行级/字段级权限、服务端登出与黑名单）；固定约束（前后端分离，React PC 前端，Python/FastAPI/SQLAlchemy/Pydantic 后端）。

- [ ] **Step 3: 绘制系统上下文图与容器图（Mermaid）**

上下文图（`flowchart`）必须包含外部参与者「平台用户（浏览器 PC）」与系统「辰光 Agent 平台」；外部 LLM 供应商仅作为被管理配置，不参与本期运行时链路，无需作为外部参与者画入。容器图必须包含：前端 SPA（React/Vite，端口 5173）、后端 API（FastAPI/uvicorn，端口 8080）、数据库（SQLite `chenguang.db` 默认 / MySQL 可选）、缓存（fakeredis 默认 / Redis 可选）、对象存储（MinIO 可选）、关系标注 HTTP/JSON + Bearer JWT。统一使用 `/api/v1` 前缀、`ResponseSchema` 响应包裹。

- [ ] **Step 4: 填写非功能约束与术语表**

非功能约束逐条对应 PRD 第 6 节：兼容性（表结构不变、接口路径与成功响应不变）、安全（JWT 密钥与有效期迁入配置、移除日志打印 token/验证码、密码 bcrypt、localStorage 存 token 为已知风险）、测试（pytest + pytest-asyncio 覆盖认证授权用例；前端 `npm run lint`/`npm run build` + 手工验收）、本地运行（SQLite + fakeredis + 可选 MinIO）与 `start.bat` 保持 GBK + CRLF。术语表至少包含：access token、refresh token、权限码、通配权限、超管、401/403 语义、RBAC、fakeredis。

- [ ] **Step 5: 验证文档**

运行：
```bash
grep -c "^## " docs/design/architecture/overview.md
grep -n "前后端分离\|React 19\|FastAPI\|46 个权限码\|智能助手" docs/design/architecture/overview.md
grep -n '```mermaid' docs/design/architecture/overview.md
```
Expected: 6 个二级标题；关键词全部命中；至少 2 个 mermaid 代码块（上下文图、容器图）。

---

### Task 2: 后端架构设计

**Files:**
- Create: `docs/design/architecture/backend.md`

**Interfaces:**
- Consumes: `docs/design/architecture/overview.md` 的边界与术语；`docs/prd/PROJECT_SPEC_V2.md` 第 4.1、4.2、5、6 节
- Produces: `docs/design/architecture/backend.md`（后端分层、认证授权流程、错误响应矩阵、配置项、模块边界）

- [ ] **Step 1: 写分层与模块边界**

章节固定为：`## 1. 分层架构`、`## 2. 模块划分与职责`、`## 3. 请求生命周期`、`## 4. 认证设计`、`## 5. 授权设计`、`## 6. 错误响应与状态码`、`## 7. 配置项`、`## 8. 种子数据与存量同步设计`。

分层写清：`api.py` 路由/依赖注入 → `service.py` 业务逻辑 → `repository.py`（继承 `BaseRepository[T]`）→ `model.py`（继承 `BaseModel`，统一 `id/created_at/updated_at`）→ `schema.py`（Pydantic 请求/响应）；`core/`（config、deps、exceptions、base_*、logger）、`infra/`（database、redis_cache、minio_client）、`middlewares/logging.py`、`utils/`（jwt_utils、password_utils）。模块清单：auth、captcha、user、role、permission、provider、model、prompt、knowledge、tool、agent。注明所有路由挂载 `/api/v1` 前缀，数据库会话通过 `Depends(get_db)` 注入。

- [ ] **Step 2: 写请求生命周期时序（Mermaid sequenceDiagram）**

必须展示：浏览器 → LoggingMiddleware → FastAPI Router → `Depends(get_current_user)` 或 `Depends(require_permission("<code>"))` → Service → Repository → AsyncSession(SQLite/MySQL) → 响应 `{code, message, data}`；并展示校验失败时由异常处理器返回 HTTP 401/403 的路径。

- [ ] **Step 3: 写认证设计**

必须覆盖：登录流程（验证码校验 Redis 5 分钟 → 用户查询 → `is_active` 检查 → bcrypt 密码校验 → 更新 `last_login` → 签发双令牌）；双令牌定义（access 默认 30 分钟、refresh 默认 7 天、HS256、载荷 `sub`/`username`/`email`/`type`/`iat`/`exp`，`type` ∈ `access`/`refresh`）；`POST /api/v1/auth/refresh` 流程（校验签名/类型/有效期 → 用户存在且启用 → 返回新 access token 与 `expires_in`，refresh 不轮换）；`GET /api/v1/auth/me` 返回结构（id、username、email、is_active、is_superuser、roles[{id,code,name}]、permissions[]）；白名单接口（`GET /health`、`GET/POST /api/v1/captcha`、`POST /api/v1/auth/login`、`POST /api/v1/auth/refresh`）与仅登录接口（`/auth/me`、`/users/me`）；配置项 `JWT_SECRET_KEY`、`ACCESS_TOKEN_EXPIRE_MINUTES=30`、`REFRESH_TOKEN_EXPIRE_DAYS=7`，移除 `jwt_utils.py` 硬编码密钥与调试打印。附「access 令牌不能刷新、refresh 令牌不能访问业务接口」与「禁用/删除用户的 refresh 刷新失败」。

- [ ] **Step 4: 写授权设计与错误响应矩阵**

授权部分必须写清 `require_permission(code) -> 依赖函数返回 User` 的判定算法：解析并校验 access token（须 `type=access`）→ 查用户并加载角色与权限（`selectin`，每次请求读库，权限变更即时生效）→ 账号不存在/禁用返回 401 → `is_superuser=true` 直接放行 → 精确匹配 `code` 或通配 `模块:*` → 不满足返回 403；并说明 `get_current_user` 保留供仅需登录接口使用，以及「除白名单外所有 `/api/v1/**` 接口必须声明权限码、默认拒绝」与「46 个权限码见 PRD 4.2.2（9 模块），文档不重复全表但必须注明引用」。错误响应矩阵必须逐项列出：登录失败（验证码错误/过期、用户不存在、密码错误、账号禁用）→ HTTP 200 + 业务码 10001–10004；受保护接口未带/非法/过期 token、用户不存在/禁用 → HTTP 401 + `{code:401,message,data:null}`；刷新失败 → HTTP 401；无权限 → HTTP 403 + `{code:403,message:"无权限：<code>",data:null}`；其他 `BizException` → HTTP 200 + 业务码；未捕获异常 → HTTP 500。注明前端 401 拦截需豁免 `/auth/login`、`/auth/refresh`、`/captcha`。

- [ ] **Step 5: 写种子数据与存量同步设计**

写清：全新库权限种子为 46 个具体权限码；`admin` 角色拥有全部 46 项、`operator` 角色为业务只读（provider/model/prompt/knowledge/tool/agent 的 `:list`，agent 另含 `:read`）+ `user:list`、`role:list`、`permission:list`；内置 `admin` 用户 `is_superuser=true` 且绑定 `admin` 角色；存量库同步只增不删、幂等：补 46 码、admin 补齐 46 码、operator 增量补默认只读、不动自定义角色与用户、保留旧通配与遗留权限行、全新种子不创建旧通配。注明接入点为 `init_data.py` 与 `bootstrap_db.py` 的迁移/初始化链路（具体实现留给后续实现计划）。

- [ ] **Step 6: 验证文档**

运行：
```bash
grep -n "require_permission\|type=access\|type=refresh\|is_superuser\|模块:\*\|即时生效\|10001\|401\|403" docs/design/architecture/backend.md | head -40
grep -c '```mermaid' docs/design/architecture/backend.md
```
Expected: 关键词全部命中；至少 1 个 mermaid 时序图；错误矩阵中 401/403 与 200+业务码场景齐全；无「TBD」「待定」等空洞占位。

---

### Task 3: 前端架构设计

**Files:**
- Create: `docs/design/architecture/frontend.md`

**Interfaces:**
- Consumes: `docs/design/architecture/overview.md`；`docs/prd/PROJECT_SPEC_V2.md` 第 4.1（FR-AUTH-05）、4.2.2、FR-RBAC-05 节
- Produces: `docs/design/architecture/frontend.md`（前端分层、路由与守卫、权限状态、令牌刷新时序、菜单/路由/按钮权限映射）

- [ ] **Step 1: 写技术栈与目录职责**

章节固定为：`## 1. 技术栈与约束`、`## 2. 目录结构与模块职责`、`## 3. 路由与守卫`、`## 4. 认证状态与令牌刷新`、`## 5. 权限状态与 hasPermission`、`## 6. 菜单/路由/按钮权限映射`、`## 7. 服务层与 Mock/API 切换`、`## 8. 与静态原型的关系`。技术栈：React 19、TypeScript 严格模式、Vite 7、React Router v7、Shadcn UI/Radix、Tailwind CSS v4、原生 fetch 封装；仅 PC 端；不新增全局状态库，用 React Context + Hook。目录职责写清 `pages/`、`layouts/DashboardLayout.tsx`、`components/`（AuthGuard、新增权限守卫与 403 页面）、`services/`（config、auth、api/*、mock/*、types/*）。

- [ ] **Step 2: 写认证状态与令牌刷新时序（Mermaid sequenceDiagram）**

必须覆盖：`tokenStorage` 扩展保存 `access_token` 与 `refresh_token`；登录成功保存双 token → 调 `GET /auth/me` 写入用户与权限上下文；应用启动时若有 token 先恢复 `/auth/me`（期间受保护页显示加载态）；请求收到 HTTP 401 且未重试过 → 发起**唯一**刷新请求（并发请求共享同一 Promise，单飞）→ 成功保存新 access token 并重放原请求一次 → 失败清空两个 token 与用户缓存并跳转 `/login`；401 拦截豁免 `/auth/login`、`/auth/refresh`、`/captcha`；退出登录清空本地状态并跳转 `/login`；HTTP 403 仅提示"无权限执行此操作"，不清空登录态、不跳转。

- [ ] **Step 3: 写权限状态与判定规则**

写清 `hasPermission(code)` 三条规则：`is_superuser === true` 恒真；权限集合包含 `code`；权限集合包含 `<模块>:*`。写清权限上下文来源（`/auth/me` 的 `permissions` 数组）与刷新策略（修改角色权限后用户刷新页面即生效，不需要重新登录）。

- [ ] **Step 4: 写菜单、路由与按钮映射**

完整列出 PRD 4.2.2 与 FR-RBAC-05 的映射：工作台/`/profile`/`/settings` 仅需登录；`/agents`→`agent:list`，`/agents/create`→`agent:create`，`/agents/:id/edit`→`agent:update`，`/agents/:id`、`/agents/:id/versions`、`/agents/:id/test`、`/agents/:id/monitor`→`agent:read`；`/models`→`model:list`，`/models/create`→`model:create`，`/models/:id/edit`→`model:update`，`/models/:id/test`→`model:list`，`/models/providers`→`provider:list`；`/prompts`→`prompt:list`，`/prompts/create`→`prompt:create`，`/prompts/:id/edit`→`prompt:update`，`/prompts/:id/versions`→`prompt:list`；`/knowledge`→`knowledge:list`，`/knowledge/create`→`knowledge:create`，`/knowledge/:id`、`/knowledge/:id/documents`、`/knowledge/:id/segments`→`knowledge:list`，`/knowledge/:id/test`→`knowledge:test`；`/tools`→`tool:list`，`/tools/create`→`tool:create`，`/tools/:id`→`tool:list`；`/system/users`→`user:list`、`/system/roles`→`role:list`、`/system/permissions`→`permission:list`；无后端模块的 `/conversations`、`/conversations/:id`、`/analytics`（含 `/analytics/costs`、`/analytics/evaluation`）、`/system/api-keys`、`/system/audit`、`/system/alerts`、`/system/settings` 本期仅需登录保持可见。按钮/动作映射：新建(`:create`)/编辑(`:update`，含知识库编辑配置与分段 `knowledge:update`)/删除(`:delete`)/分配角色(`user:assign-role`)/分配权限(`role:assign-permission`)/发布(`prompt:publish`、`agent:publish`)/回滚(`prompt:rollback`、`agent:rollback`)/上传与重试(`knowledge:upload`)/检索测试(`knowledge:test`)/测试连接(`provider:test`)/工具测试(`tool:test`)/工具启停(`tool:update`)/Agent 启停(`agent:publish`)。路由守卫：直接访问无权 URL 重定向 `/403`（未登录跳 `/login`）；菜单项无权限不渲染，父分组全无权限不渲染。

- [ ] **Step 5: 写服务层与原型关系**

写清 `USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false'`、`API_BASE` 默认 `http://localhost:8080/api`、`app/.env.local` 当前为 `VITE_USE_MOCK=false`、`VITE_API_BASE=http://localhost:8080/api/v1`；Mock 模式下登录服务同步保持可用（支持本地模拟权限，不破坏现有页面）。说明静态 HTML 原型（`docs/design/ui/prototypes/`）是设计态参考，与 React 实现共享同一设计 token 和权限可见性规则，不是运行时代码。

- [ ] **Step 6: 验证文档**

运行：
```bash
grep -n "hasPermission\|单飞\|/403\|agent:read\|knowledge:upload\|VITE_USE_MOCK" docs/design/architecture/frontend.md | head -30
grep -c '```mermaid' docs/design/architecture/frontend.md
```
Expected: 关键词全部命中；至少 1 个 mermaid 时序图；映射表覆盖 PRD 中全部前端路由。

---

### Task 4: 部署运行视图、架构决策记录与交叉核对

**Files:**
- Create: `docs/design/architecture/deployment.md`
- Create: `docs/design/architecture/adr.md`

**Interfaces:**
- Consumes: Task 1–3 的三份文档与 `docs/prd/PROJECT_SPEC_V2.md`
- Produces: `docs/design/architecture/deployment.md`、`docs/design/architecture/adr.md`（架构设计产物收口）

- [ ] **Step 1: 写部署与运行视图**

`deployment.md` 章节：`## 1. 本地开发运行拓扑`（uvicorn `src.main:app --port 8080 --reload`、`cd app && npm run dev` 5173、SQLite `chenguang.db`、fakeredis、可选 MinIO；`start.bat` 一键启动；`bootstrap_db.py` 建库/迁移/备份重建；`init_data.py` 演示数据幂等；演示账号 admin/123456）；`## 2. 可选基础设施`（`docker compose -f docker/docker-compose.yaml up -d` 提供 MySQL/Redis/MinIO）；`## 3. 配置与环境变量`（`.env` 经 pydantic-settings 的 `BaseSettings` 加载、`get_settings()` 为 `lru_cache` 单例；列出 DB_*、REDIS_*、`JWT_SECRET_KEY`、`ACCESS_TOKEN_EXPIRE_MINUTES=30`、`REFRESH_TOKEN_EXPIRE_DAYS=7`、`VITE_USE_MOCK`、`VITE_API_BASE`）；`## 4. 部署拓扑图`（Mermaid flowchart）；`## 5. 安全与运维约束`（CORS 允许 `http://localhost:3000`、`http://localhost:5173`；日志不打印 token/验证码；`start.bat` 必须 GBK + CRLF）。

- [ ] **Step 2: 写架构决策记录（ADR）**

`adr.md` 每条采用「背景 / 决策 / 备选与取舍 / 后果」四段，至少包含：

- ADR-01 前后端分离与 PC-only React 前端（排除单体、移动端、小程序）。
- ADR-02 认证采用「短 access + 长 refresh（无状态 JWT、不轮换、无黑名单）」（记录方案 1/2/3 取舍，选定 2）。
- ADR-03 授权采用 FastAPI 依赖注入 `require_permission(code)`（对比全局中间件/装饰器，选择显式依赖）。
- ADR-04 权限粒度选操作级方案 B（9 模块 46 码，对比 A 模块级、C 读写二分）。
- ADR-05 权限不写入 JWT、每次请求读库（即时生效）。
- ADR-06 双 token 存 localStorage（接受 XSS 风险，记录后续 HttpOnly Cookie 演进方向）。
- ADR-07 错误语义：认证/授权失败 HTTP 401/403；登录失败保持 200 + 业务码；其余 BizException 保持 200。
- ADR-08 数据库表结构不变（refresh token 无状态，无新增表/字段），仅种子/同步逻辑调整。
- ADR-09 智能助手仅占位不实现（预留 `assistant:*` 命名空间）。

- [ ] **Step 3: 与 PRD 交叉核对**

逐项对照 PRD：确认 `overview.md`/`backend.md`/`frontend.md`/`deployment.md`/`adr.md` 中的 46 个权限码、9 个模块、4 条白名单、仅登录接口、前端路由映射、JWT 配置默认值、401/403 语义、种子同步规则与 PRD 第 4、6、7 节无矛盾；发现不一致立即修正对应文档。把核对结论写入 `adr.md` 末尾 `## 交叉核对记录`（列出 5 项：「权限码与映射」「认证与错误语义」「前端路由守卫」「种子与存量升级」「非目标边界」，每项注明「一致」或修订说明）。

- [ ] **Step 4: 验证**

运行：
```bash
ls docs/design/architecture/
grep -n "ADR-0" docs/design/architecture/adr.md | head -12
grep -n "交叉核对记录\|权限码与映射\|非目标边界" docs/design/architecture/adr.md
grep -n "5173\|8080\|GBK\|JWT_SECRET_KEY" docs/design/architecture/deployment.md
```
Expected: 共 5 个文档文件（overview/backend/frontend/deployment/adr）；ADR-01 至 ADR-09 存在；交叉核对 5 项齐全；运行参数全部命中。
