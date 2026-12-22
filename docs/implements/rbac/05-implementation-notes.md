# 05 实现说明与运维

> 文档版本：v1.1（2026-12-22）
> 范围：后端 RBAC 授权功能的实现记录、种子与存量同步、安全清理、已知限制、演进建议与多智能体编排
> 相关文档：[01 授权设计](01-authorization-design.md)、[02 权限映射](02-permission-map.md)、[03 接口参考](03-api-reference.md)、[06 独立模块开发手册](06-rbac-package.md)
>
> 版本说明：v1.1 起授权判定迁入 `src/modules/rbac` 独立包（五件套），本文第 3.2 节与“改动文件”表已同步；历史测试摘要见 04，最新测试用例与报告见 `docs/test/backend/`。

---

## 1. 实现概览

本次实现遵循既有分层架构：

```text
api.py（路由 + Depends 权限依赖）
  → service.py（业务逻辑）
    → repository.py（数据访问）
      → model.py（SQLAlchemy ORM）
        → schema.py（Pydantic 请求/响应）
```

认证与授权作为横切能力处理：

- `src/core/deps.py`：`get_current_user`、`require_permission`（薄适配，委托 RBACService）；
- `src/modules/rbac/`：授权判定五件套（`model` / `schema` / `repository` / `service` / `api`）；
- `src/core/exceptions.py`：`BizException` 增加 `http_status`，新增 `UnauthorizedException`、`ForbiddenException`；
- 各业务模块 `api.py`：挂载 `Depends(require_permission("<code>"))`；
- `src/modules/auth/`：新增 `GET /auth/me`；
- `init_data.py` 与 `scripts/sync_rbac_permissions.py`：权限种子与存量同步。

---

## 2. 改动文件清单

> 依据本次交付物与文件内容整理；未执行 git 操作。

### 2.1 核心与工具

| 文件 | 改动 |
| --- | --- |
| `src/core/exceptions.py` | `BizException` 新增 `http_status`；新增 `UnauthorizedException`（401）、`ForbiddenException`（403）；异常处理器按 `http_status or 200` 返回，响应体固定 `{code, message, data}` |
| `src/core/deps.py` | 新增 `bearer_scheme`（`HTTPBearer(auto_error=False)`）与 `require_permission`；`get_current_user` 统一抛 401；移除调试输出；v1.1 起授权判定委托 `src/modules/rbac/service.py` |
| `src/utils/jwt_utils.py` | 移除令牌明文打印与调试输出；保留 `encode_jwt` / `verify_jwt` / `oauth2_scheme` |

### 2.2 认证模块

| 文件 | 改动 |
| --- | --- |
| `src/modules/auth/schema.py` | 新增 `RoleBrief`、`MeResponse` |
| `src/modules/auth/service.py` | 新增 `AuthService.get_me`；登录日志只记录用户名，不再打印 token；移除 token 明文调试输出 |
| `src/modules/auth/api.py` | 新增 `GET /auth/me`，仅依赖 `get_current_user` |

### 2.3 业务模块路由

| 文件 | 改动 |
| --- | --- |
| `src/modules/user/api.py` | 挂载 `user:list/create/delete/assign-role`；`/users/me` 保持 `get_current_user` |
| `src/modules/role/api.py` | 挂载 `role:list/create/update/delete/assign-permission` |
| `src/modules/permission/api.py` | 挂载 `permission:list/create/update/delete` |
| `src/modules/provider/api.py` | 挂载 `provider:list/create/update/delete/test` |
| `src/modules/model/api.py` | 挂载 `model:list/create/update/delete` |
| `src/modules/prompt/api.py` | 挂载 `prompt:list/create/update/delete/publish/rollback` |
| `src/modules/knowledge/api.py` | 挂载 `knowledge:list/create/update/delete/upload/test`；上传接口由“仅登录”升级为 `knowledge:upload` |
| `src/modules/tool/api.py` | 挂载 `tool:list/create/update/delete/test`；启停归入 `tool:update` |
| `src/modules/agent/api.py` | 挂载 `agent:list/read/create/update/delete/publish/rollback`；启停与发布归入 `agent:publish` |

### 2.4 种子与同步

| 文件 | 改动 |
| --- | --- |
| `init_data.py` | `PERM_DEFS` 调整为 47 个权限码（含智能助手）；`OPERATOR_READONLY_PERMS` 为 11 项；`seed_auth` 为 admin/operator 分配默认权限 |
| `scripts/sync_rbac_permissions.py` | 新增幂等、只增不删的存量库权限同步脚本 |

### 2.5 测试与多智能体

| 文件 | 改动 |
| --- | --- |
| `pytest.ini` | 配置 `asyncio_mode = auto`、`testpaths = test`（限定仓库内测试目录，避免收集工作区中未跟踪的第三方目录） |
| `test/rbac/__init__.py` | 新增 |
| `test/rbac/conftest.py` | 新增：内存库、种子、客户端、令牌夹具；v1.1 增加 `api_with_db` 夹具供权限变更用例使用 |
| `test/rbac/test_unauthorized.py` | 新增：401 语义 |
| `test/rbac/test_authorization.py` | 新增：403/放行/401 优先级 |
| `test/rbac/test_auth_me.py` | 新增：`/auth/me` |
| `test/rbac/test_wildcard_superuser.py` | 新增：超管与通配 |
| `test/rbac/test_rbac_service.py` | v1.1 新增：`RBACService` 纯规则 15 例 |
| `test/rbac/test_rbac_repository.py` | v1.1 新增：联表查询与权限回收 5 例 |
| `test/rbac/test_rbac_api.py` | v1.1 新增：`/rbac/check` 与端到端权限回收 16 例 |
| `test/rbac/test_rbac_route_audit.py` | v1.1 新增：受保护路由授权声明巡检 15 例 |
| `.claude/agents/rbac-implement-agent.md` | 新增：主智能体定义 |
| `.claude/agents/rbac-coding-agent.md` | 新增：编码子智能体定义 |
| `.claude/agents/rbac-test-agent.md` | 新增：测试子智能体定义 |
| `.claude/agents/rbac-document-agent.md` | 新增：文档子智能体定义 |

### 2.6 文档

| 文件 | 说明 |
| --- | --- |
| `docs/implements/rbac/unit-test-report.md` | 测试子智能体产出（本目录已有，未修改） |
| `docs/implements/rbac/01-authorization-design.md` ～ `05-implementation-notes.md`、`README.md` | 本文档集 |

---

## 3. 关键实现说明

### 3.1 认证依赖

`get_current_user` 的执行顺序：

1. 从 `Authorization` 头取 Bearer 凭证；缺失或为空 → `UnauthorizedException("未登录或缺少访问令牌")`；
2. `verify_jwt` 解码；异常（过期、签名错误、格式错误）→ `UnauthorizedException("未登录或 token 已失效")`；
3. `sub` 转整数；失败 → 同上；
4. `db.get(User, user_id)`；用户不存在 → `UnauthorizedException("用户不存在")`；
5. `is_active` 为假 → `UnauthorizedException("账号已被禁用")`；
6. 返回 `User`（`roles`、`permissions` 由 `selectin` 预加载）。

`HTTPBearer(auto_error=False)` 的作用：凭证缺失时不返回 FastAPI 默认的 `{"detail": "Not authenticated"}`，而是交给统一 401 异常处理，保证响应体格式一致。

### 3.2 授权依赖

`require_permission(code)` 本身只做依赖包装，判定交给 `RBACService.ensure`（实现位于 `src/modules/rbac/service.py`）：

```python
# core/deps.py
async def permission_checker(user: User = Depends(get_current_user)) -> User:
    return RBACService.ensure(user, code)

# modules/rbac/service.py
if user.is_superuser:
    return "superuser"

required = PermissionCode.parse(code)
codes = RBACService.effective_codes(user)
if required.raw in codes:
    return "exact"
if required.wildcard in codes:
    return "wildcard"
return None  # ensure 据此抛 ForbiddenException
```

- 超管豁免先于权限码匹配；
- 精确码与通配码是“或”关系；
- 失败消息包含所需权限码，便于前端提示与排障。

### 3.3 异常处理

`register_exception_handlers` 注册两个处理器：

| 异常 | HTTP | 响应体 |
| --- | ---: | --- |
| `BizException` 及其子类 | `exc.http_status or 200` | `{"code": exc.code, "message": exc.message, "data": None}` |
| 未捕获 `Exception` | 500 | `{"code": 500, "message": "服务器内部错误", "data": None}` |

因此：

- `UnauthorizedException` → HTTP 401；
- `ForbiddenException` → HTTP 403；
- 普通 `BizException`（如登录失败、业务校验失败）→ HTTP 200 + 业务码。

### 3.4 `/auth/me`

`AuthService.get_me`：

1. 将 `user.roles` 转为 `RoleBrief` 列表；
2. 用 `RBACService.effective_codes(user)` 求并集；
3. `sorted(...)` 后返回；
4. 无角色用户返回 `roles=[]`、`permissions=[]`，超管身份由 `is_superuser` 表达。

---

## 4. 种子数据与存量同步

### 4.1 全新数据库

执行：

```bash
cd D:/zip解压
./.venv/Scripts/python.exe init_data.py
```

`init_data.seed_auth` 的行为：

- 仅当 `users` 表为空时执行（其他 seed 函数同样按表判空）；
- 创建内置角色：`admin`（管理员）、`operator`（运营人员）；
- 创建 47 个具体权限码，来自 `PERM_DEFS`，按 user/role/permission/provider/model/prompt/knowledge/tool/agent/assistant 分组；
- 为 `admin` 角色授予全部 47 项；
- 为 `operator` 角色授予 `OPERATOR_READONLY_PERMS` 中的 11 项默认权限；
- 创建内置 `admin` 用户（`is_superuser=True`，密码来自 `ADMIN_CREDENTIALS`，默认 `123456`），并绑定 `admin` 角色；
- 全新种子不创建旧通配权限（如 `agent:*`）与历史权限（`user:update`、`role:assign`）。

### 4.2 存量数据库

`init_data.py` 在用户表非空时会整体跳过，因此已有库不能靠重复执行 `init_data.py` 补齐权限，需要使用同步脚本：

```bash
cd D:/zip解压
./.venv/Scripts/python.exe scripts/sync_rbac_permissions.py
```

脚本行为：

1. 读取数据库现有权限码，缺失的 47 个规范权限码按 `PERM_DEFS` 补齐；
2. 为内置 `admin` 角色补齐全部 47 项授权；
3. 为内置 `operator` 角色补齐 11 项默认授权；
4. 不删除任何既有权限、角色授权或用户角色绑定；
5. 不修改自定义角色与用户；
6. 先 `select` 判重再 `insert`，不依赖数据库方言的 upsert；
7. 所有写操作在同一事务内，异常时回滚；
8. 可重复执行，结果一致且不产生重复行。

注意事项：

- 本次无表结构变更，无需执行 Alembic 迁移；同步脚本只写数据；
- 同步脚本为独立运维脚本，**未自动挂入应用启动流程**，需要手动执行（或由部署流水线调用）；
- 脚本要求 `admin`、`operator` 角色已存在；缺失时记录 warning 并跳过该角色；
- 脚本不建表、不创建角色、不创建用户；全新库请先执行 `init_data.py`；
- 建议执行前备份数据库（SQLite 直接复制 `chenguang.db`）；
- 脚本通过 `src.infra.database` 访问数据库，使用 ORM `select`/`insert`，不依赖特定数据库方言的 upsert；默认 SQLite 环境可直接使用，切换 MySQL 后建议先在测试库执行验证；
- 旧通配权限（`agent:*`、`model:*`、`prompt:*`、`knowledge:*`、`tool:*`）与 `user:update`、`role:assign` 会保留，并继续参与判定（历史遗留行为）。

### 4.3 推荐运维顺序

| 场景 | 步骤 |
| --- | --- |
| 全新环境 | 建表/迁移 → `init_data.py` → 启动服务 |
| 已有数据库升级 | 备份数据库 → `sync_rbac_permissions.py` → 验证 `permissions` 行数与 admin/operator 授权 → 启动服务 |
| 新增权限码 | 更新 `PERM_DEFS` 与 PRD/前端映射 → 执行同步脚本 → 在角色管理中授权 |

---

## 5. 安全清理

本次完成：

- `src/utils/jwt_utils.py`：移除 JWT 明文/载荷打印，编码与校验过程中不再向控制台输出 token；
- `src/modules/auth/service.py`：登录成功只记录用户名（`用户 [username] 登录成功，已签发访问令牌`），不记录 token 明文；
- `src/core/deps.py`：移除认证过程中的调试打印；
- `src/modules/captcha/service.py`：移除 `verify_captcha` 中打印验证码与用户输入的调试 `print`。

仍需注意：

- JWT 密钥硬编码在源码中，仓库泄露即密钥泄露；
- access token 存于前端 `localStorage` 属于已知风险（PRD 已记录）。

---

## 6. 已知限制

### 6.1 认证与令牌

| 限制 | 说明 | 建议 |
| --- | --- | --- |
| JWT 密钥硬编码 | `SECRET_KEY` 直接写在 `src/utils/jwt_utils.py` | 迁入 `.env`/`Settings`，支持轮换 |
| 有效期硬编码 | access token 固定 30 分钟 | 配置化，按环境调整 |
| 未实现 refresh token | 无 `POST /auth/refresh`；登录响应无 `refresh_token`、`expires_in` | 按 PRD FR-AUTH-02 实现双令牌 |
| 无服务端登出/黑名单 | access token 有效期内无法主动失效 | 引入 jti + Redis 黑名单或短时效 + refresh |
| 无登录限流/锁定 | 可被暴力尝试密码 | 增加 IP/账号维度限流与失败计数 |
| 登录失败语义 | HTTP 200 + 业务码 10001–10004 | 保持现状，前端按 `code` 展示 |

### 6.2 授权

| 限制 | 说明 | 建议 |
| --- | --- | --- |
| 超管保护未实现 | 未拦截删除/禁用最后一个超管、清空 admin 角色权限 | 在 user/role service 增加保护校验 |
| 仅模块级通配 | 不支持全局 `*` | 如有“全局只读”需求再扩展匹配策略 |
| 无审计日志 | 授权变更与拒绝事件不可追溯 | 新增审计表与日志切面 |
| 每次请求读库 | 无权限缓存 | 当前量级可接受；高并发时引入 Redis 缓存并在变更处失效 |
| 错误码粒度粗 | 401/403 的 `code` 与 HTTP 相同 | 可增加细分业务码，保持 HTTP 语义不变 |
| 参数校验未包裹 | FastAPI 422 返回 `{"detail": ...}` | 如需统一响应，注册 `RequestValidationError` 处理器 |

### 6.3 前端与联调

| 限制 | 说明 |
| --- | --- |
| 前端尚未接入 | 菜单/路由/按钮权限、`/403` 页面、401 自动续期均未实现 |
| 路径风格不统一 | 部分集合接口无尾斜杠（`POST /roles`），部分列表带尾斜杠（`GET /roles/`），前端需按实际路径调用 |
| 前端缓存权限 | `/auth/me` 结果需页面刷新或重新拉取后才更新；后端已即时生效 |

---

## 7. 后续演进建议

按优先级建议：

1. **认证配置化**：把 `SECRET_KEY`、算法、access 有效期迁入 `Settings`，增加启动校验（禁止默认密钥用于生产）。
2. **实现 refresh token**：新增 `POST /auth/refresh`，区分 token 类型，处理轮换/撤销；登录响应补齐 `refresh_token`、`expires_in`。
3. **前端权限接入**：`hasPermission`、菜单过滤、路由守卫、按钮隐藏、403 页面、401 单飞刷新；对应 PRD FR-RBAC-04。
4. **超管保护**：禁止删除/禁用最后一个可用超管，禁止清空内置 admin 角色的全部权限。
5. **审计日志**：记录角色权限变更、用户角色变更、权限拒绝事件（操作者、目标、前后值、时间、IP）。
6. **路由权限静态巡检**：增加测试或脚本，扫描所有非 GET 路由，断言存在 `require_permission` 声明。
7. **权限缓存（可选）**：在角色/用户/权限变更接口中同步失效 `user:{id}:permissions` 缓存，保持即时生效。
8. **统一响应校验错误**：注册 `RequestValidationError` 处理器，将 422 也包裹为 `{code, message, data}`。
9. **路径风格统一**：消除尾斜杠差异，减少 307/405。
10. **登录安全**：验证码一次性、失败限流、异常登录告警。

---

## 8. 多智能体编排说明

本次 RBAC 授权功能按多智能体架构组织，定义文件位于 `.claude/agents/`。

### 8.1 角色职责

| 智能体 | 文件 | 职责 |
| --- | --- | --- |
| `rbac-implement-agent`（主） | `.claude/agents/rbac-implement-agent.md` | 只协调与发号施令，不直接写业务代码；按顺序调度编码、测试、文档子智能体；汇总结果 |
| `rbac-coding-agent`（编码） | `.claude/agents/rbac-coding-agent.md` | 按五层架构实现权限依赖、401/403、`/auth/me`、路由权限挂载、种子与同步脚本；遵循 Python 规范（等效 `/python-pro`） |
| `rbac-test-agent`（测试） | `.claude/agents/rbac-test-agent.md` | 节点一：为每个 API 编写单元测试；节点二：运行测试并编写 `unit-test-report.md` |
| `rbac-document-agent`（文档） | `.claude/agents/rbac-document-agent.md` | 使用 `/doc-coauthoring` 工作流编写本目录 Markdown 文档，并与代码逐项核对 |

### 8.2 编排流程

```mermaid
flowchart TD
    A[主智能体 rbac-implement-agent] -->|1. 下达编码任务| B[编码子智能体 rbac-coding-agent]
    B -->|交付代码| C{导入/语法检查}
    C -->|通过| D[测试子智能体 rbac-test-agent]
    C -->|失败| B
    D -->|节点一：编写测试用例| E[运行 pytest]
    E -->|失败| F[主智能体转交编码子智能体修复]
    F --> B
    E -->|通过| G[节点二：编写 unit-test-report.md]
    G --> H[文档子智能体 rbac-document-agent]
    H -->|doc-coauthoring + 代码核对| I[输出 docs/implements/rbac/*.md]
    I --> J[主智能体汇总并执行 rongchuang-review-commit-push]
```

### 8.3 实际结果

- 编码子智能体完成核心依赖、认证接口、47 码种子、同步脚本与 9 个业务模块路由挂载；
- 测试子智能体完成 `test/rbac/` 下 1 个 `conftest.py` 与 9 个测试文件、173 个用例（v1.1 新增 54 例 + 既有回归 119 例），全部通过；
- 文档子智能体完成本目录 6 篇文档；
- 测试报告：[unit-test-report.md](unit-test-report.md)。

---

## 9. 验收与自检命令

```bash
cd D:/zip解压

# 1. 导入检查（确认路由与依赖可加载）
./.venv/Scripts/python.exe -c "import src.main"

# 2. 运行 RBAC 授权测试
./.venv/Scripts/python.exe -m pytest test/rbac -v

# 3. 全新库初始化（仅空库）
./.venv/Scripts/python.exe init_data.py

# 4. 存量库权限同步（先备份数据库）
./.venv/Scripts/python.exe scripts/sync_rbac_permissions.py
```

手工验证建议：

1. 用 `admin` 登录，调用 `GET /api/v1/auth/me`，确认 `is_superuser=true`、`permissions` 含 47 项；
2. 用 `operator` 登录，确认 `permissions` 恰为 11 项默认权限；
3. operator 调用 `POST /api/v1/agents`，确认 HTTP 403 且 `message` 为 `无权限：agent:create`；
4. 不带 token 调用 `GET /api/v1/users`，确认 HTTP 401；
5. 修改 operator 角色权限后，用同一 token 立即复查接口，确认无需重新登录；
6. 调用 `GET /health`、`GET /api/v1/captcha`，确认公开接口不受影响。

文档自检记录：

- 47 个权限码与 `init_data.PERM_DEFS`、各 `api.py` 中 `require_permission(...)` 声明逐一比对，无缺漏、无多余；
- 9 个业务模块 73 个路由 + auth 模块 2 个路由 = 75 个路由（不含 captcha 与本次新增的 `POST /rbac/check`），“方法 + 路径 + 权限码”与文档映射一致；
- 4 个无权限码路由（`POST /auth/login`、`GET /auth/me`、`GET /users/me`、`POST /rbac/check`）符合公开/仅登录约定；`GET /health`、`GET/POST /captcha` 为公开接口；
- 401/403 消息、登录业务码、`/auth/me` 字段与代码一致；
- 复跑 `pytest test/rbac`：173 passed（其中 `test_rbac_route_audit.py` 用静态断言保证白名单外的路由必须声明权限码，且 47 个权限码全部被接口使用）。

---

## 10. 相关文件索引

| 主题 | 文件 |
| --- | --- |
| 授权设计 | [01-authorization-design.md](01-authorization-design.md) |
| 权限码/接口/菜单映射 | [02-permission-map.md](02-permission-map.md) |
| 接口参考 | [03-api-reference.md](03-api-reference.md) |
| 测试摘要（历史） | [04-test-summary.md](04-test-summary.md) |
| 测试用例（最新） | [docs/test/backend/test-cases.md](../../test/backend/test-cases.md) |
| 测试报告（最新） | [docs/test/backend/test-report.md](../../test/backend/test-report.md) |
| 独立模块开发手册 | [06-rbac-package.md](06-rbac-package.md) |
| 认证依赖 | `src/core/deps.py` |
| 授权判定 | `src/modules/rbac/service.py`、`src/modules/rbac/repository.py` |
| 授权接口 | `src/modules/rbac/api.py` |
| 异常体系 | `src/core/exceptions.py` |
| 当前用户接口 | `src/modules/auth/api.py`、`src/modules/auth/service.py`、`src/modules/auth/schema.py` |
| 权限种子 | `init_data.py` |
| 存量同步 | `scripts/sync_rbac_permissions.py` |
