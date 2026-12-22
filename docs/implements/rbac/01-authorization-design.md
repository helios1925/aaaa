# 01 授权设计

> 模块：后端 RBAC 授权
> 文档版本：v1.1（2026-12-22，授权判定迁入 `src/modules/rbac` 独立包）
> 适用代码：`src/modules/rbac/*`、`src/core/deps.py`、`src/core/exceptions.py`、`src/modules/auth/*`、`src/modules/*/api.py`
> 需求依据：[PROJECT_SPEC_V3.md](../../prd/PROJECT_SPEC_V3.md) 第 5 节（FR-RBAC-01～04）、第 10 节
> 数据依据：[DATABASE_DESIGN_REPORT.md](../../design/db/DATABASE_DESIGN_REPORT.md) 第 8、9 节

---

## 1. 设计目标

后端 RBAC 授权要解决一个问题：**登录成功的用户，是否有权执行当前接口对应的操作或访问对应菜单数据**。

设计目标与实现结论：

| 目标 | 实现方式 | 状态 |
| --- | --- | --- |
| 默认拒绝 | 除公开白名单与仅登录接口外，所有受保护路由显式声明 `Depends(require_permission("<code>"))` | 已实现 |
| 操作级权限 | 10 个模块、47 个权限码，格式 `<模块>:<动作>` | 已实现 |
| 多角色并集 | `User M:N Role M:N Permission`，有效权限为全部角色权限码的并集 | 已实现 |
| 超管豁免 | `user.is_superuser = true` 在权限码匹配前直接放行，但仍要求登录且账号启用 | 已实现 |
| 模块通配 | 持有 `模块:*` 即拥有该模块全部动作权限 | 已实现 |
| 权限即时生效 | 权限不写入 JWT；每次请求从数据库读取用户、角色与权限 | 已实现 |
| 错误语义区分 | 未认证返回 HTTP 401，无权限返回 HTTP 403，登录失败保持 HTTP 200 + 业务码 | 已实现 |
| 成功响应兼容 | 既有接口成功响应结构保持 `{code, message, data}` 不变 | 已实现 |
| 前端权限感知 | 前端通过 `GET /auth/me` 获取用户与权限集合 | 后端接口已提供；前端接入不在本次范围 |

---

## 2. 范围与未包含项

### 2.1 本次已交付

1. 统一认证依赖 `get_current_user`：解析 Bearer access token、查用户、校验账号启用。
2. 统一授权依赖 `require_permission(code)`：判定由 `src/modules/rbac/service.py` 的 `RBACService.ensure` 完成（超管豁免 → 精确码 → `模块:*` 通配 → 拒绝）；权限码在路由注册期解析，非法码会让应用启动失败。
3. 认证/授权异常体系：`UnauthorizedException`（HTTP 401）、`ForbiddenException`（HTTP 403）。
4. `GET /api/v1/auth/me` 返回当前用户、角色与有效权限码；`POST /api/v1/rbac/check` 提供仅需登录的权限自检（回库读取最新权限）。
5. 全部业务路由的权限码挂载：46 个写接口 + 28 个只读接口（含智能助手两个接口）。
6. 全新库权限种子（47 码、admin/operator 默认授权）与存量库幂等同步脚本。
7. 移除 JWT 明文打印等安全清理。
8. 单元测试 173 个用例（新增 54 + 回归 119），全部通过；路由巡检测试保证白名单外的接口必须声明权限码，且 47 个权限码全部被接口使用。

### 2.2 明确未包含（与 PRD 的差异）

| 未包含项 | 现状 | 影响 |
| --- | --- | --- |
| refresh token 与 `POST /auth/refresh` | 未实现。登录只返回 `access_token`，无 `refresh_token`、`expires_in` | 前端无法自动续期；access token 过期后需重新登录 |
| JWT 配置化 | `SECRET_KEY`、30 分钟有效期仍硬编码在 `src/utils/jwt_utils.py` | 更换密钥/有效期需改代码，未走 `.env`/`Settings` |
| 超管保护 | 未实现「至少保留一个可用超管」的删除/禁用/清空权限拦截 | 误操作可能移除最后一个超管 |
| 前端权限控制 | 前端菜单/路由/按钮权限、403 页面、自动续期未接入 | 后端已提供 401/403 与 `/auth/me`；前端接入后以页面刷新或重新拉取 `/auth/me` 更新展示 |
| 审计日志 | 未记录授权变更与拒绝事件 | 无法追溯“谁在何时改了谁的权限” |
| 数据级/行级/字段级权限 | 不做 | 只能控制操作，不能控制“只能看自己创建的数据” |
| 全局通配 `*` | 只支持单模块 `<module>:*` | 超管是唯一的全局放行方式 |
| 权限缓存 | 每次请求读库，无 Redis 权限缓存 | 当前 47 码量级下可接受；高并发时需评估 |
| 登出/令牌黑名单 | 不做 | access token 在有效期内无法主动失效 |

---

## 3. 权限模型

### 3.1 实体关系

沿用既有模型，不新增表、不修改表结构：

```mermaid
erDiagram
    users ||--o{ user_roles : "拥有角色"
    roles ||--o{ user_roles : "被用户绑定"
    roles ||--o{ role_permissions : "拥有权限"
    permissions ||--o{ role_permissions : "被角色授予"
```

对应 ORM：

| 实体 | 文件 | 关键字段/关系 |
| --- | --- | --- |
| `User` | `src/modules/user/model.py` | `id`、`username`、`email`、`hashed_password`、`is_active`、`is_superuser`、`last_login`、`roles`（M:N，`lazy="selectin"`） |
| `Role` | `src/modules/role/model.py` | `id`、`code`、`name`、`description`、`permissions`（M:N，`lazy="selectin"`） |
| `Permission` | `src/modules/permission/model.py` | `id`、`code`、`name`、`description` |
| `user_roles` | `src/modules/role/model.py` | 复合主键 `(user_id, role_id)`，双向 `ON DELETE CASCADE` |
| `role_permissions` | `src/modules/role/model.py` | 复合主键 `(role_id, permission_id)`，双向 `ON DELETE CASCADE` |

### 3.2 有效权限计算

用户的有效权限码集合为：

```text
effective_permissions(user) = ⋃ permissions(role)  for role in user.roles
```

实现位于 `src/modules/rbac/service.py`（`RBACService.effective_codes`）：

```python
return {permission.code for role in user.roles for permission in role.permissions}
```

- `User.roles` 与 `Role.permissions` 均为 `lazy="selectin"`：加载用户时按 `selectin` 预加载角色，加载角色时再按 `selectin` 预加载权限（两次批量查询），判定时只做内存并集。
- 同一权限码被多个角色重复授予时，`set` 天然去重。
- `/auth/me` 返回前对权限码排序，便于前端稳定渲染与测试断言。

### 3.3 为什么权限不写入 JWT

权限写入 JWT 会导致：

- 管理员调整角色权限后，必须等 token 过期或用户重新登录才生效，违反“即时生效”目标；
- token 体积随权限数量增长；
- 无法在服务端即时撤销权限。

因此 JWT 只承载用户标识（`sub`、`username`、`email`），权限每次请求从数据库读取。`get_current_user` 通过 `db.get(User, user_id)` 获取用户，`roles`/`permissions` 由 `selectin` 预加载。

---

## 4. 权限码规范

### 4.1 格式

```text
<模块>:<动作>
```

- 全小写；模块名与动作名均使用小写英文与连字符（如 `assign-role`、`assign-permission`）。
- 动作语义：`list` 查看列表/详情（agent 例外，见下）、`read` 查看详情、`create` 新建、`update` 修改、`delete` 删除、`publish` 发布、`rollback` 回滚、`upload` 上传、`test` 测试、`assign-role` 分配角色、`assign-permission` 分配权限。
- 共 10 个模块、47 个权限码，完整目录见 [02-permission-map.md](02-permission-map.md)。

### 4.2 通配规则

- 通配码固定为 `<模块>:*`，例如 `agent:*`。
- 判定时由所需权限码推导通配码：`user:create` → `user:*`。
- 通配只覆盖同一模块，不会跨模块放大权限：持有 `agent:*` 不能访问 `user:list`。
- 不支持全局 `*`；全局放行只由 `is_superuser` 承担。

### 4.3 模块划分

| 模块 | 权限码数量 | 说明 |
| --- | ---: | --- |
| `user` | 4 | 用户查询、创建、删除、分配角色 |
| `role` | 5 | 角色 CRUD 与分配权限 |
| `permission` | 4 | 权限 CRUD |
| `provider` | 5 | 供应商 CRUD 与连通性测试 |
| `model` | 4 | 模型 CRUD |
| `prompt` | 6 | Prompt CRUD、发布、回滚 |
| `knowledge` | 6 | 知识库、文档、分段、检索测试 |
| `tool` | 5 | 工具 CRUD、启停、测试 |
| `agent` | 7 | Agent CRUD、发布/启停、回滚 |
| `assistant` | 1 | 智能助手对话与模型列表 |
| **合计** | **47** | |

---

## 5. 判定规则

### 5.1 判定顺序

`require_permission(code)` 的判定顺序固定为：

1. **登录态**：`get_current_user` 解析 `Authorization: Bearer <access_token>`，校验签名、过期时间、`sub`、用户存在、`is_active`。任一步失败抛 `UnauthorizedException` → HTTP 401。
2. **超管豁免**：`user.is_superuser == True` 直接放行，不再看权限码。
3. **精确匹配**：用户有效权限集合包含所需 `code`，放行。
4. **模块通配**：用户有效权限集合包含 `<module>:*`，放行。
5. **默认拒绝**：以上都不满足，抛 `ForbiddenException("无权限：<code>")` → HTTP 403。

关键实现（`src/modules/rbac/service.py`，`core.deps.require_permission` 仅做依赖包装）：

```python
if user.is_superuser:
    return "superuser"

required = PermissionCode.parse(code)
codes = RBACService.effective_codes(user)
if required.raw in codes:
    return "exact"
if required.wildcard in codes:
    return "wildcard"
return None  # 调用方据此抛 ForbiddenException
```

### 5.2 规则矩阵

| 场景 | 登录态 | `is_superuser` | 精确码 | `模块:*` | 结果 |
| --- | --- | --- | --- | --- | --- |
| 未携带 token | 无 | — | — | — | HTTP 401 |
| token 非法/过期 | 非法 | — | — | — | HTTP 401 |
| 用户不存在 | 用户缺失 | — | — | — | HTTP 401 |
| 账号禁用 | 已禁用 | — | — | — | HTTP 401 |
| 超管，无任何角色 | 有效 | 是 | 无 | 无 | 放行 |
| 普通用户，精确码命中 | 有效 | 否 | 有 | — | 放行 |
| 普通用户，仅模块通配 | 有效 | 否 | 无 | 有 | 放行 |
| 普通用户，无相关权限 | 有效 | 否 | 无 | 无 | HTTP 403 |

### 5.3 401 优先于 403

`require_permission` 内部先依赖 `get_current_user`，因此未登录用户访问写接口得到 **401**，而不是 403。这一行为由测试
`test_unauthenticated_write_is_401_not_403` 覆盖。

### 5.4 鉴权先于资源查找

权限依赖在路由处理函数执行前完成，因此即使路径参数指向不存在的资源，也会先返回 403，而不是业务 404。例如 operator 调用
`DELETE /users/1`（用户不存在）仍返回 403。这一行为符合“先校验操作权限，再查找资源”的安全顺序。

### 5.5 即时生效

- 管理员修改角色权限（`PUT /roles/{id}/permissions`）或用户角色（`PUT /users/{id}/roles`）后，下一次请求立即按新权限判定，无需用户重新登录。
- 后端不缓存权限，也不把权限写入 JWT。
- 前端缓存的权限来自 `/auth/me`；页面刷新或重新拉取 `/auth/me` 后菜单/按钮更新。缓存未更新期间的无权请求仍会被后端 403 拒绝。

---

## 6. 请求流程时序

### 6.1 受保护接口

```mermaid
sequenceDiagram
    autonumber
    participant C as 客户端
    participant R as FastAPI 路由
    participant A as get_current_user
    participant P as require_permission
    participant DB as 数据库

    C->>R: 请求 /api/v1/** + Authorization: Bearer token
    R->>P: Depends(require_permission("<code>"))
    P->>A: Depends(get_current_user)
    A->>A: HTTPBearer(auto_error=False) 取凭证

    alt 凭证缺失 / 非法 / 过期 / sub 非法
        A-->>R: UnauthorizedException
        R-->>C: HTTP 401 {code:401,message,data:null}
    else 凭证可解析
        A->>DB: db.get(User, user_id)
        DB-->>A: User + roles + permissions（selectin）
        alt 用户不存在或账号禁用
            A-->>R: UnauthorizedException
            R-->>C: HTTP 401 {code:401,message,data:null}
        else 登录态有效
            A-->>P: User
            alt is_superuser = true
                P-->>R: 放行
            else 精确码命中或 模块:* 命中
                P-->>R: 放行
            else 权限不足
                P-->>R: ForbiddenException
                R-->>C: HTTP 403 {code:403,message:"无权限：<code>",data:null}
            end
            R->>DB: Service → Repository 业务读写
            DB-->>R: 业务结果
            R-->>C: HTTP 200 {code:200,message:"success",data:...}
        end
    end
```

### 6.2 仅需登录接口

`GET /api/v1/auth/me`、`GET /api/v1/users/me`、`POST /api/v1/rbac/check` 只依赖 `get_current_user`，不校验权限码：

- 未登录 / token 失效 / 用户不存在 / 账号禁用 → HTTP 401；
- 登录有效 → HTTP 200，返回用户信息（`/auth/me` 额外返回角色与权限集合；`/rbac/check` 返回指定权限码的判定结果）。

### 6.3 公开接口

不经过认证依赖：

| 接口 | 说明 |
| --- | --- |
| `GET /health` | 健康检查，直接返回 `{"status":"ok"}` |
| `GET /api/v1/captcha` | 获取验证码 |
| `POST /api/v1/captcha` | 校验验证码 |
| `POST /api/v1/auth/login` | 登录 |

---

## 7. 错误语义

### 7.1 HTTP 状态与业务码

`BizException` 新增 `http_status` 字段：`http_status` 有值时使用该 HTTP 状态码，否则沿用历史上的 HTTP 200。异常处理器统一输出：

```json
{"code": 403, "message": "无权限：user:create", "data": null}
```

| 场景 | HTTP 状态 | 响应 `code` | 响应 `message` 示例 | 说明 |
| --- | ---: | ---: | --- | --- |
| 登录：验证码不存在/过期 | 200 | 10001 | 验证码不存在或已过期 | 登录失败保持 200 + 业务码 |
| 登录：验证码错误 | 200 | 10002 | 验证码错误 | 同上 |
| 登录：用户不存在 | 200 | 10002 | 用户不存在 | 同上 |
| 登录：密码错误 | 200 | 10003 | 密码错误 | 同上 |
| 登录：用户被禁用 | 200 | 10004 | 用户已被禁用 | 同上 |
| 受保护接口：未携带 token | 401 | 401 | 未登录或缺少访问令牌 | 真实 HTTP 401 |
| 受保护接口：token 非法/过期 | 401 | 401 | 未登录或 token 已失效 | 真实 HTTP 401 |
| 受保护接口：用户不存在 | 401 | 401 | 用户不存在 | 真实 HTTP 401 |
| 受保护接口：账号禁用 | 401 | 401 | 账号已被禁用 | 真实 HTTP 401 |
| 已登录但无权限 | 403 | 403 | 无权限：`<code>` | 真实 HTTP 403 |
| 其他业务异常 | 200 | 业务码 | 由 `BizException` 指定 | 保持既有约定 |
| 未捕获异常 | 500 | 500 | 服务器内部错误 | 全局兜底 |
| 请求参数/请求体校验失败 | 422 | — | FastAPI 默认 `{"detail": ...}` | 框架级校验，未包裹为 `ResponseSchema` |

### 7.2 登录失败为什么不是 401

`POST /auth/login` 是公开接口，登录失败属于“业务结果”而非“访问受保护资源时未认证”。因此保留 HTTP 200 + 业务码
10001–10004，前端登录页根据 `code` 展示具体错误。只有“访问受保护接口”和“刷新令牌”（本期未实现）才返回 HTTP 401。

### 7.3 403 的 message 约定

- 固定格式：`无权限：<缺失的权限码>`；
- 例：`无权限：user:create`、`无权限：agent:rollback`；
- 前端可据此提示“无权限执行此操作”，并可用于排查角色授权配置；
- 不返回用户已有的权限列表，避免信息泄露。

---

## 8. 扩展方式

### 8.1 新增受保护接口

1. 在对应模块 `api.py` 的路由函数参数中声明权限依赖：

```python
from fastapi import Depends
from src.core.deps import require_permission
from src.modules.user.model import User

@router.post("/{agent_id}/clone", response_model=ResponseSchema[AgentRead])
async def clone_agent(
    agent_id: int,
    svc: AgentService = Depends(get_agent_service),
    _user: User = Depends(require_permission("agent:create")),
):
    result = await svc.clone_agent(agent_id)
    return ResponseSchema(data=result)
```

2. 优先复用已有权限码：
   - 新增“创建类”操作 → `模块:create`；
   - 新增“查询类”操作 → `模块:list`（agent 详情类用 `agent:read`）；
   - 新增“状态切换/发布类”操作 → 归入资源已有的 `update`/`publish`，不轻易新增权限码。
3. 若确实需要新权限码：
   - 在 `init_data.py` 的 `PERM_DEFS` 中追加 `(code, 中文名, 描述)`；
   - 同步更新 `docs/prd/PROJECT_SPEC_V3.md` §5.2 与前端权限映射；
   - 在存量库执行 `scripts/sync_rbac_permissions.py`，把新码补入数据库并授予 `admin`；
   - 在角色管理中为需要的角色勾选新权限。
4. 为新增接口补充测试：
   - 未登录 → 401；
   - 无权限 → 403；
   - 有权限/超管/通配 → 不被 401/403 拦截。

### 8.2 新增仅需登录接口

只声明 `Depends(get_current_user)`，不要声明 `require_permission`：

```python
current_user: User = Depends(get_current_user)
```

仅限“当前用户自己的资料/偏好”类接口；涉及管理数据的接口必须声明权限码。

### 8.3 新增公开接口

必须显式加入公开白名单，并在 PRD §5.1 与测试中登记。默认拒绝原则下，未声明认证依赖的路由应被视为配置缺陷。

### 8.4 新增模块

按项目分层约定创建 `src/modules/<name>/{model,schema,repository,service,api}.py`，在 `src/main.py` 注册路由，并在
`init_data.py` 中增加该模块的权限码。新模块的权限码命名空间使用 `<name>:<action>`。

---

## 9. 设计取舍

| 取舍点 | 选择 | 理由 |
| --- | --- | --- |
| 权限粒度 | 操作级方案 B（47 码） | 能区分“能看不能改/能改不能删”，同时数量可控 |
| 校验位置 | FastAPI 依赖 `require_permission` | 与既有 `Depends` 风格一致，显式声明、易审计；不用全局中间件以免路径匹配复杂 |
| 权限存储 | 不写入 JWT，每次请求读库 | 保证即时生效，避免 token 膨胀与撤销困难 |
| 通配 | 仅 `<module>:*` | 满足历史通配权限与模块级授权，风险低于全局 `*` |
| 超管 | `is_superuser` 布尔字段 | 与既有模型一致，满足“超管不被权限配置锁死” |
| 错误语义 | 认证/授权用真实 401/403，其他业务异常保持 200 | 前端可统一拦截 401、提示 403，同时不破坏既有业务错误处理 |

---

## 10. 关键代码索引

| 能力 | 文件 | 关键符号 |
| --- | --- | --- |
| 认证依赖 | `src/core/deps.py` | `get_current_user`、`bearer_scheme` |
| 权限并集 | `src/modules/rbac/service.py` | `RBACService.effective_codes` |
| 通配推导 | `src/modules/rbac/model.py` | `PermissionCode.wildcard` |
| 授权依赖 | `src/core/deps.py` → `src/modules/rbac/service.py` | `require_permission` → `RBACService.ensure` |
| 权限码解析 | `src/modules/rbac/model.py` | `PermissionCode.parse` |
| 权限回库查询 | `src/modules/rbac/repository.py` | `RBACRepository.get_permission_codes` |
| 权限自检接口 | `src/modules/rbac/api.py` | `POST /rbac/check` |
| 401/403 异常 | `src/core/exceptions.py` | `UnauthorizedException`、`ForbiddenException`、`register_exception_handlers` |
| 当前用户接口 | `src/modules/auth/api.py` | `GET /auth/me` |
| 当前用户组装 | `src/modules/auth/service.py` | `AuthService.get_me` |
| 权限种子 | `init_data.py` | `PERM_DEFS`、`OPERATOR_READONLY_PERMS` |
| 存量同步 | `scripts/sync_rbac_permissions.py` | `_sync_permissions`、`_sync_role_permissions` |
| 测试 | `test/rbac/` | 用例见 [test-cases.md](../../test/backend/test-cases.md)，结果见 [test-report.md](../../test/backend/test-report.md) |
