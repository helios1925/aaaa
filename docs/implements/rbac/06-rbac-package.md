# RBAC 独立模块开发手册

> 适用版本：2026-12-22 起
> 读者：后端维护者、需要为接口追加权限校验的开发人员
> 代码位置：`src/modules/rbac/`

---

## 1. 这个模块解决什么问题

平台里“谁能做什么”只应该有一处实现。本次把原先散落在 `src/core/deps.py` 的授权判定（超管豁免、精确权限码、`模块:*` 通配、默认拒绝）全部迁入 `src/modules/rbac` 独立包，形成五件套分层：

- `require_permission("agent:create")` 挂在业务路由上；
- `GET /auth/me` 返回当前用户的有效权限集合；
- `POST /api/v1/rbac/check` 供调用方单独确认某个权限码。

三条路径共享同一个 `RBACService`，不会出现“菜单能看、接口不认”的规则漂移。

**边界**：本模块只回答“有没有权限”，不负责登录、令牌签发、用户/角色/权限的增删改查。后三者仍分别属于 `auth`、`user`、`role`、`permission` 模块。

---

## 2. 目录与分层

```text
src/modules/rbac/
├── __init__.py      包说明
├── model.py         RBAC 领域模型聚合 + PermissionCode 值对象
├── schema.py        请求/响应模型（PermissionCheckRequest / PermissionCheckResult）
├── repository.py    数据访问：联表查询用户权限码
├── service.py       领域规则：超管、精确码、通配码、默认拒绝
└── api.py           HTTP 接口：POST /rbac/check
```

| 层 | 文件 | 职责 | 不做什么 |
|---|---|---|---|
| 模型层 | `model.py` | 聚合 `User` / `Role` / `Permission` 与两张关联表；提供权限码解析 | 不新建数据表、不写查询 |
| 数据层 | `repository.py` | 联表取权限码（只读） | 不做放行判断、不抛 HTTP 异常 |
| 领域层 | `service.py` | 判定规则与命中原因 | 不解析 HTTP 请求、不拼装 `ResponseSchema` 包装 |
| 协议层 | `schema.py` | 入参格式与出参结构 | 不含业务规则 |
| 接口层 | `api.py` | 路由、依赖注入、统一响应包装 | 不写判定逻辑 |

### 为什么没有自建数据表

RBAC 的实体是既有的三张表：`users`、`roles`、`permissions`，以及 `user_roles`、`role_permissions` 两张关联表。它们分别由 `user`、`role`、`permission` 模块持有。若在 `rbac/model.py` 里重新声明 `Table`，SQLAlchemy 会因同一张表被映射两次而报错。

因此 `model.py` 只做两件事：

1. 统一再导出 `User`、`Role`、`Permission`、`user_roles`、`role_permissions`，其他模块需要 RBAC 实体时从聚合入口引用；
2. 定义不依赖 ORM 的 `PermissionCode` 值对象，负责解析 `<模块>:<动作>` 并推导 `<模块>:*`。

对应地，目录仍按五件套组织，但内容与有表模块不同：`api` / `schema` / `service` 是常规三件；`model.py` 不定义 ORM 表（只做聚合再导出 + `PermissionCode` 值对象）；`repository.py` 是只读查询，不继承 `BaseRepository` 的 CRUD。

---

## 3. 调用链

```mermaid
flowchart LR
    A[业务路由<br/>Depends(require_permission(code))] --> B[core.deps.require_permission]
    B --> C[core.deps.get_current_user]
    C --> D[RBACService.ensure]
    D --> E[RBACService.can]
    E --> F[RBACService.effective_codes]

    G[POST /rbac/check] --> H[RBACService.check]
    H --> I[RBACRepository.get_permission_codes]
    I --> J[(user_roles<br/>role_permissions<br/>permissions)]

    K[GET /auth/me] --> L[RBACService.effective_codes]
```

两条判定路径的差别：

| 路径 | 是否额外回库 | 适用场景 |
|---|---|---|
| `RBACService.ensure` / `can` | 否：使用本次请求中 `get_current_user` 已加载的 `user.roles`（`selectin`），不额外发授权查询 SQL | 每个业务接口的权限依赖 |
| `RBACService.check` | 是：联表查询最新权限码 | 对外权限自检接口 |

两者最终都走 `RBACService.match`，规则只有一份。

> “不额外回库”指不为判定再发一条 SQL，不代表数据来自缓存：`get_current_user` 每次请求都会从数据库加载用户及其角色权限，因此权限变更从下一次请求起生效。`GET /auth/me` 属于 `auth` 模块，只是复用 `RBACService.effective_codes` 生成权限列表。

---

## 4. 五件套逐项说明

### 4.1 `model.py`

```python
PERMISSION_CODE_SEPARATOR = ":"
WILDCARD_ACTION = "*"
MatchReason = Literal["superuser", "exact", "wildcard"]

@dataclass(frozen=True, slots=True)
class PermissionCode:
    raw: str
    module: str
    action: str

    @classmethod
    def parse(cls, raw: str) -> PermissionCode: ...
    @property
    def wildcard(self) -> str: ...
```

- `parse` 对缺失分隔符、空模块、空动作抛 `ValueError`；对非字符串抛 `TypeError`。
- `wildcard` 返回 `f"{module}:*"`，是通配匹配的唯一来源。

### 4.2 `schema.py`

| 模型 | 字段 | 说明 |
|---|---|---|
| `PermissionCheckRequest` | `code` | 长度 3–100，正则 `^[a-z][a-z0-9_-]*:(?:[a-z][a-z0-9_-]*|\*)$`；动作可以是具体动作或通配符 `*`，非法输入返回 422 |
| `PermissionCheckResult` | `code`、`allowed`、`is_superuser`、`matched_by` | `matched_by` 取 `superuser` / `exact` / `wildcard` / `null` |

### 4.3 `repository.py`

```python
class RBACRepository:  # 只读仓库，不继承 BaseRepository
    def __init__(self, db: AsyncSession) -> None: ...
    async def get_permission_codes(self, user_id: int) -> set[str]: ...
```

SQL 等价于：

```sql
SELECT DISTINCT p.code
FROM permissions p
JOIN role_permissions rp ON rp.permission_id = p.id
JOIN user_roles ur      ON ur.role_id = rp.role_id
WHERE ur.user_id = :user_id;
```

用户无角色时返回空集合，不抛异常。

### 4.4 `service.py`

| 方法 | 类型 | 说明 |
|---|---|---|
| `effective_codes(user)` | 静态 | 角色权限并集；不额外发授权 SQL（用户与角色由本次请求的 `get_current_user` 加载） |
| `match(codes, code)` | 静态 | 在一组权限码中匹配，返回 `exact` / `wildcard` / `None` |
| `can(user, code)` | 静态 | 超管优先，其次 `match(effective_codes(user), code)` |
| `ensure(user, code)` | 静态 | 未通过抛 `ForbiddenException("无权限：<code>")`，通过返回原用户 |
| `check(user, code)` | 异步 | 超管直接返回；否则回库查询后匹配，返回 `PermissionCheckResult` |

判定顺序固定为：**超管 → 精确码 → 模块通配 → 拒绝**。不要在其他地方另写一套。

### 4.5 `api.py`

```text
POST /api/v1/rbac/check
权限要求：仅需登录（不声明权限码）
请求：{"code": "agent:create"}   // 也可以是 "agent:*"，用于查询是否持有该通配码
响应：{"code": 200, "message": "success",
       "data": {"code": "agent:create", "allowed": false,
                "is_superuser": false, "matched_by": null}}
```

失败语义：

| 场景 | HTTP | body |
|---|---|---|
| 未携带或令牌失效 | 401 | `{"code": 401, "message": "...", "data": null}` |
| 权限码格式非法 | 422 | FastAPI 默认校验结构 |
| 已登录但无该权限 | 200 | `allowed=false`，属于正常判定结果，不是错误 |

---

## 5. `core/deps.py` 现在做什么

`core/deps.py` 退化为薄适配层：

- `get_current_user`：认证（解析 Bearer 令牌、校验用户存在与启用），仍然是 401 的唯一来源；
- `require_permission(code)`：把 `RBACService.ensure` 包装成 FastAPI 依赖；在**路由注册期**解析一次权限码（非法码会让应用启动失败，而不是请求时 500），并在依赖函数上挂 `permission_code` 属性供路由巡检读取；
- `PageParams`：分页参数，与 RBAC 无关。

原先的 `get_user_permission_codes` 与 `_module_wildcard` 已删除，调用方统一改为 `RBACService.effective_codes` / `PermissionCode.wildcard`。

---

## 6. 开发指南

### 6.1 给新接口加权限

```python
from src.core.deps import require_permission

@router.post("", summary="创建某资源")
async def create_item(
    data: ItemCreate,
    service: ItemService = Depends(get_item_service),
    _user: User = Depends(require_permission("item:create")),
):
    ...
```

规则：

1. 每个受保护路由显式声明权限码，不依赖“默认开放”；
2. 权限码格式 `<模块>:<动作>`，全小写；格式非法会在应用启动时抛错；
3. 演示/测试类操作独立成码（如 `provider:test`），状态切换归入所属资源的更新动作；
4. `test/rbac/test_rbac_route_audit.py` 会自动巡检：白名单外的路由若忘记声明权限码，测试直接失败。

### 6.2 新增一个权限码

1. 在 `init_data.py` 的 `PERM_DEFS` 中追加 `(code, 中文名, 描述)`；
2. 视角色定位加入 `OPERATOR_READONLY_PERMS`（只读权限才加入）；
3. 存量库执行 `.venv/Scripts/python.exe scripts/sync_rbac_permissions.py`（只增不删、幂等）；
4. 在 `docs/implements/rbac/02-permission-map.md` 补充接口/菜单映射；
5. 若前端需要按该码显隐，同步 `app/src/auth/mockPermissions.ts` 与 `routePermissions.ts`。

### 6.3 常见排错

| 现象 | 排查顺序 |
|---|---|
| 接口返回 403，消息为 `无权限：xxx` | 确认用户角色是否含该码或 `模块:*`；确认权限码拼写；用 `POST /rbac/check` 复现 |
| 已给角色授权但仍 403 | 确认授权写入了 `role_permissions`；确认用户绑定了该角色；确认请求头令牌属于该用户 |
| 超管仍 403 | 两条路径都判断 `is_superuser`，正常情况不会 403；若出现，检查令牌 `sub` 是否指向另一个非超管账号 |
| `/rbac/check` 返回 422 | 权限码必须全小写且包含 `:`，例如 `Agent:List` 非法；`agent:*` 是合法入参，可用来查询是否持有该通配码 |
| 权限变更后不生效 | 业务接口每次请求都会重新加载用户与角色，权限变更从下一次请求起生效；若前端菜单未变，需重新拉取 `/auth/me` |

---

## 7. 测试

| 文件 | 用例数 | 关注点 |
|---|---:|---|
| `test/rbac/test_rbac_service.py` | 15 | 纯规则判定 |
| `test/rbac/test_rbac_repository.py` | 5 | 联表查询、权限回收 |
| `test/rbac/test_rbac_api.py` | 18 | `/rbac/check` 放行/拒绝/401/422；撤销权限后 403、授权后 200 的端到端用例 |
| `test/rbac/test_rbac_route_audit.py` | 16 | 白名单外路由必须声明权限码；权限码与 46 项目录双向覆盖；13 条路由映射抽样 |
| 既有 5 个文件（均在 `test/rbac/`） | 119 | 回归：9 个模块写接口 403、只读放行、超管与通配、`/auth/me` |

执行：

```bash
.venv/Scripts/python.exe -m pytest test/rbac -q
```

用例清单见 `docs/test/backend/test-cases.md`，执行结果见 `docs/test/backend/test-report.md`。

---

## 8. 已知限制与演进方向

- `require_permission` 依赖 `get_current_user` 已加载的 `user.roles`；若将来改为延迟加载，需同步调整 `RBACService.effective_codes`，否则会产生 N+1 查询。
- `/rbac/check` 无频率限制，可被用于权限探测；如需暴露给不可信客户端，应先加限流。
- 不支持数据级权限（如“只能看自己创建的 Agent”），与 PRD 的非目标一致。
- 若后续引入权限缓存（Redis），应保证角色/权限变更时主动失效，并且不改变“默认拒绝”的判定顺序。
