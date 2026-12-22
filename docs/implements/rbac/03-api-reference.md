# 03 接口参考

> 文档版本：v1.1（2026-12-22，新增 `POST /rbac/check`）
> 适用接口：本次授权功能新增/受影响的认证与业务接口
> 统一前缀：`/api/v1`（健康检查 `GET /health` 除外）
> 统一响应：`{"code": 200, "message": "success", "data": ...}`

---

## 1. 通用约定

### 1.1 认证方式

受保护接口需在请求头携带：

```http
Authorization: Bearer <access_token>
```

- 认证方案使用 HTTP Bearer；使用其他方案（如 `Basic`）按“未携带有效凭证”处理，返回 401。
- access token 由 `POST /api/v1/auth/login` 签发，JWT 有效期 30 分钟（当前硬编码于 `src/utils/jwt_utils.py`）。
- 权限不写入 token；每次请求由后端读取数据库中的用户、角色与权限。

### 1.2 登录态与权限码

| 接口类型 | 依赖 | 失败语义 |
| --- | --- | --- |
| 公开接口 | 无 | — |
| 仅需登录 | `get_current_user` | 未登录/失效/禁用 → 401 |
| 受保护接口 | `require_permission("<code>")` | 未登录 → 401；已登录无权限 → 403 |

---

## 2. `GET /api/v1/auth/me`（新增）

### 2.1 基本信息

| 项 | 值 |
| --- | --- |
| 方法 | `GET` |
| 路径 | `/api/v1/auth/me` |
| 鉴权 | 仅需登录（`Depends(get_current_user)`），无需权限码 |
| 请求体 | 无 |
| 查询参数 | 无 |
| 成功响应 | `ResponseSchema[MeResponse]` |

### 2.2 请求示例

```http
GET /api/v1/auth/me HTTP/1.1
Host: localhost:8080
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### 2.3 响应字段

`data` 字段（`MeResponse`）：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | integer | 用户 ID |
| `username` | string | 用户名 |
| `email` | string | 邮箱 |
| `is_active` | boolean | 是否启用 |
| `is_superuser` | boolean | 是否超级管理员 |
| `roles` | array | 角色列表，元素为 `{id, code, name}`；无角色时 `[]` |
| `permissions` | array[string] | 有效权限码，去重后按字典序排序；无角色时 `[]` |

`roles` 元素（`RoleBrief`）：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | integer | 角色 ID |
| `code` | string | 角色编码，如 `operator` |
| `name` | string | 角色名称，如 `运营人员` |

### 2.4 响应示例（operator 用户）

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "id": 2,
    "username": "ops",
    "email": "ops@example.com",
    "is_active": true,
    "is_superuser": false,
    "roles": [
      {
        "id": 2,
        "code": "operator",
        "name": "运营人员"
      }
    ],
    "permissions": [
      "agent:list",
      "agent:read",
      "knowledge:list",
      "model:list",
      "permission:list",
      "prompt:list",
      "provider:list",
      "role:list",
      "tool:list",
      "user:list"
    ]
  }
}
```

> 示例中的 `id` 为示意值，实际以数据库为准。

其他角色形态：

| 用户形态 | `roles` | `permissions` | `is_superuser` |
| --- | --- | --- | --- |
| 内置 `admin` | `[{"code":"admin", ...}]` | 全部 47 个权限码 | `true` |
| 无角色的超管 | `[]` | `[]` | `true` |
| 仅持有 `agent:*` 的用户 | 对应角色 | `["agent:*"]` | `false` |

### 2.5 错误响应

| 场景 | HTTP | 响应体 |
| --- | ---: | --- |
| 未携带 token | 401 | `{"code":401,"message":"未登录或缺少访问令牌","data":null}` |
| token 非法/过期 | 401 | `{"code":401,"message":"未登录或 token 已失效","data":null}` |
| 用户不存在 | 401 | `{"code":401,"message":"用户不存在","data":null}` |
| 账号被禁用 | 401 | `{"code":401,"message":"账号已被禁用","data":null}` |

---

## 3. `POST /api/v1/auth/login`（既有接口，成功结构不变）

本次只做安全清理，不改变登录请求/成功响应结构。

### 3.1 请求

```http
POST /api/v1/auth/login
Content-Type: application/json
```

```json
{
  "username": "admin",
  "password": "123456",
  "captcha_key": "550e8400-e29b-41d4-a716-446655440000",
  "captcha_code": "A3BX"
}
```

### 3.2 成功响应

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "token_type": "bearer"
  }
}
```

> 当前登录响应**仅包含** `access_token` 与 `token_type`；未实现 `refresh_token`、`expires_in`。

### 3.3 登录失败（HTTP 200 + 业务码）

| 场景 | HTTP | `code` | `message` |
| --- | ---: | ---: | --- |
| 验证码不存在/过期 | 200 | 10001 | 验证码不存在或已过期 |
| 验证码错误 | 200 | 10002 | 验证码错误 |
| 用户不存在 | 200 | 10002 | 用户不存在 |
| 密码错误 | 200 | 10003 | 密码错误 |
| 用户被禁用 | 200 | 10004 | 用户已被禁用 |

响应体示例：

```json
{
  "code": 10003,
  "message": "密码错误",
  "data": null
}
```

登录失败**不会**返回 HTTP 401，前端登录页不应把登录失败纳入 401 自动跳转逻辑。

---

## 4. `GET /api/v1/users/me`（既有接口，鉴权方式不变）

| 项 | 值 |
| --- | --- |
| 方法 | `GET` |
| 路径 | `/api/v1/users/me` |
| 鉴权 | 仅需登录（`get_current_user`） |
| 成功响应 | `ResponseSchema[UserRead]` |

`data` 字段：`{id, username, email, is_active}`。未登录/账号禁用返回 401，语义与 `/auth/me` 一致。

> 若前端需要角色与权限集合，使用 `/auth/me`；`/users/me` 保持原有精简结构。

---

## 5. 401 与 403 响应格式

### 5.1 401 Unauthorized

触发条件：

1. 未携带 `Authorization` 头；
2. 认证方案不是 Bearer；
3. token 签名错误、格式非法、已过期；
4. token 的 `sub` 无法解析为整数；
5. token 对应用户不存在；
6. 用户 `is_active = false`。

格式：

```json
{
  "code": 401,
  "message": "未登录或 token 已失效",
  "data": null
}
```

- `message` 随具体原因变化，见 2.5 节；
- HTTP 状态码与响应体 `code` 均为 401；
- 由 `UnauthorizedException` + 全局异常处理器产生。

### 5.2 403 Forbidden

触发条件：登录态有效，但用户既不是超管，也不具备所需精确权限码或 `<module>:*` 通配码。

格式：

```json
{
  "code": 403,
  "message": "无权限：user:create",
  "data": null
}
```

- `message` 固定为 `无权限：<所需权限码>`；
- HTTP 状态码与响应体 `code` 均为 403；
- 不返回用户已有权限，避免信息泄露；
- 由 `ForbiddenException` + 全局异常处理器产生。

### 5.3 前端处理建议

| 状态 | 建议处理 |
| --- | --- |
| 401 | 清除本地登录态并跳转登录页；但必须豁免 `/auth/login`、`/captcha`（以及未来实现后的 `/auth/refresh`） |
| 403 | 提示“无权限执行此操作”，不清空登录态、不跳转登录页 |
| 200 + 业务码 | 按 `message` 在业务页面提示，不影响登录态 |
| 422 | 表单参数校验失败，展示 FastAPI 返回的 `detail` |

---

## 6. `require_permission` 使用示例

### 6.1 受保护接口（真实代码形态）

以 Agent 创建接口为例（`src/modules/agent/api.py`）：

```python
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from src.core.base_schema import ResponseSchema
from src.core.deps import require_permission
from src.infra.database import get_db
from src.modules.agent.schema import AgentCreate, AgentRead
from src.modules.agent.service import AgentService
from src.modules.user.model import User

router = APIRouter(prefix="/agents", tags=["Agent管理"])


def get_agent_service(db: AsyncSession = Depends(get_db)) -> AgentService:
    return AgentService(db)


@router.post("", response_model=ResponseSchema[AgentRead], summary="创建Agent")
async def create_agent(
    data: AgentCreate,
    svc: AgentService = Depends(get_agent_service),
    _user: User = Depends(require_permission("agent:create")),
):
    result = await svc.create_agent(data)
    return ResponseSchema(data=result)
```

要点：

- `require_permission(...)` 返回一个 FastAPI 依赖，校验通过时返回当前 `User`；
- 路由处理函数中不需要再手动判断权限；
- `_user` 前缀下划线表示该参数仅用于触发依赖校验，业务逻辑未使用；
- 依赖可放在参数列表任意位置，FastAPI 会按依赖关系先执行认证与授权。

### 6.2 仅需登录接口

```python
from src.core.deps import get_current_user

@router.get("/me", response_model=ResponseSchema[MeResponse])
async def get_me(
    current_user: User = Depends(get_current_user),
):
    ...
```

### 6.3 直接调用领域服务（非路由场景）

如需要在 Service/工具代码中判断权限，直接调用 `RBACService`：

```python
from src.modules.rbac.service import RBACService

# 需要超管豁免 + 精确码 + 通配的完整语义
allowed = RBACService.can(user, "agent:create") is not None

# 只要有效权限码（不做超管豁免）
codes = RBACService.effective_codes(user)
```

`RBACService.can` 已包含超管豁免，与接口判定保持一致；不要在其他地方自行比较权限码字符串。

### 6.4 权限自检接口

```text
POST /api/v1/rbac/check
权限要求：仅需登录
请求：{"code": "agent:create"}
（`code` 也可以是 `agent:*`，用于查询是否持有该模块的通配权限）
响应：{"code": 200, "message": "success",
       "data": {"code": "agent:create", "allowed": false,
                "is_superuser": false, "matched_by": null}}
```

该接口会回库读取用户最新权限码（不依赖会话缓存），适合调试与前端按需校验；业务接口内部仍使用 `require_permission`，不额外发起该请求。

---

## 7. 对既有接口的兼容性

| 维度 | 是否变化 | 说明 |
| --- | --- | --- |
| 接口路径 | 不变 | 未修改任何既有路径；新增 `/auth/me` |
| 请求参数/请求体 | 不变 | 未修改既有请求模型 |
| 成功响应结构 | 不变 | 仍为 `{code, message, data}`；分页仍为 `{items, total, page, page_size}` |
| 成功响应字段 | 不变 | 未增删既有字段 |
| 登录成功响应 | 不变 | 仍为 `access_token` + `token_type`；未加 refresh token |
| 未认证访问 | 变化（预期） | 以前可能直接进入业务逻辑，现在统一返回 HTTP 401 |
| 无权限访问 | 变化（预期） | 现在返回 HTTP 403，而不是业务错误或成功 |
| 其他业务异常 | 不变 | 仍为 HTTP 200 + 业务码 |
| 参数校验失败 | 不变 | FastAPI 默认 422 + `detail`（未包裹为 `ResponseSchema`） |

兼容性结论：

1. 已按“先登录、后业务”的前端调用方式不受影响，只要携带 token 且具备权限，成功响应与之前完全一致。
2. 前端若存在“未登录也能打开页面”的路径，将在调用接口时收到 401，需要补齐登录跳转。
3. 前端 401 拦截必须豁免 `/auth/login`、`/captcha`，否则登录失败会触发错误的重定向/刷新循环。
4. 前端收到 403 时应只提示无权限，不应清除 token 或跳转登录页。

---

## 8. 接口清单（受影响范围）

### 8.1 新增

| 方法 | 路径 | 鉴权 |
| --- | --- | --- |
| GET | `/api/v1/auth/me` | 仅需登录 |
| POST | `/api/v1/rbac/check` | 仅需登录（回库校验当前用户自身权限码） |

### 8.2 行为变化（挂载权限码）

- 46 个写接口：user 3、role 4、permission 3、provider 4、model 3、prompt 5、knowledge 10、tool 6、agent 7、assistant 1。
- 28 个只读接口：user 4、role 3、permission 3、provider 2、model 2、prompt 3、knowledge 5、tool 2、agent 3、assistant 1。
- 完整映射见 [02-permission-map.md](02-permission-map.md)。

### 8.3 不变（公开/仅登录）

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/health` | 公开 |
| GET | `/api/v1/captcha` | 公开 |
| POST | `/api/v1/captcha` | 公开 |
| POST | `/api/v1/auth/login` | 公开 |
| GET | `/api/v1/users/me` | 仅需登录 |
