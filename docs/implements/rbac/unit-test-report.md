# RBAC 授权功能单元测试报告

> 历史快照（2026-12-21）：本文记录首次交付时的 119 例口径。最新用例与结果见 [docs/test/backend/test-cases.md](../../test/backend/test-cases.md) 与 [test-report.md](../../test/backend/test-report.md)。
> 模块：RBAC 授权（认证 401 / 鉴权 403 / 超管豁免 / 模块通配 / `/auth/me`）
> 测试目录：`test/rbac/`
> 报告生成时间：2026-12-21
> 执行结果：**119 passed，0 failed，通过率 100%**

---

## 1. 测试环境

| 项目 | 版本 / 配置 |
| --- | --- |
| Python | 3.13.8 |
| 解释器 | `D:/zip解压/.venv/Scripts/python.exe` |
| pytest | 9.0.2 |
| pytest-asyncio | 1.3.0（`asyncio_mode = auto`） |
| httpx | 0.28.1（`AsyncClient` + `ASGITransport`，进程内调用 FastAPI） |
| SQLAlchemy | 2.x 异步 ORM（`sqlalchemy.ext.asyncio`） |
| 数据库 | SQLite 内存库 `sqlite+aiosqlite://` + `StaticPool` |
| 密码哈希 | bcrypt（`src.utils.password_utils.hash_password`） |
| 缓存 | 项目内置 `fakeredis`（仅验证码接口使用，无外部 Redis 依赖） |
| 外部依赖 | 不依赖 MySQL / Redis / MinIO，测试可离线运行 |

隔离方式：

- 每个用例创建独立的内存 SQLite 引擎并执行 `Base.metadata.create_all`；
- 通过 `app.dependency_overrides[get_db]` 注入测试会话，用例结束后清理 override 并 `engine.dispose()`；
- 种子数据直接复用 `init_data.PERM_DEFS`（46 项）与 `init_data.OPERATOR_READONLY_PERMS`（10 项），保证测试与生产初始化数据同源；
- 访问令牌由 `src.utils.jwt_utils.encode_jwt` 签发，过期令牌使用 `jwt.encode` 手工构造。

---

## 2. 测试范围与用例统计

### 2.1 文件与用例数

| 测试文件 | 用例数 | 覆盖范围 |
| --- | ---: | --- |
| `test/rbac/conftest.py` | — | 内存库、种子数据、HTTP 客户端、令牌工厂夹具 |
| `test/rbac/test_unauthorized.py` | 18 | 未认证 401 语义、禁用用户、公开接口 |
| `test/rbac/test_authorization.py` | 78 | 45 个写接口 403、27 个只读接口放行、401 优先级、登录态接口 |
| `test/rbac/test_precise_permission_allow.py` | 6 | 精确权限放行、多角色权限并集、登录失败 HTTP 200 + 业务码 |
| `test/rbac/test_auth_me.py` | 6 | `/auth/me` 返回结构、各角色权限集合 |
| `test/rbac/test_wildcard_superuser.py` | 11 | 超管豁免、`agent:*` 通配、越权提示 |
| **合计** | **119** | |

### 2.2 种子数据

| 数据 | 说明 |
| --- | --- |
| 权限 | `PERM_DEFS` 共 46 项；另建 `agent:*` 通配权限 1 项 |
| 角色 | `admin`（46 项权限）、`operator`（10 项只读权限）、`wildcard`（仅 `agent:*`） |
| 用户 | `admin`（超管 + admin 角色）、`ops`（operator 角色）、`norole`（超管、无角色）、`wild`（wildcard 角色）、`disabled`（禁用用户） |
| 密码 | 统一 `123456`（bcrypt 哈希在测试会话内只计算一次） |

### 2.3 写接口权限码映射（operator 全部应 403）

| 模块 | 接口 → 所需权限码 | 数量 |
| --- | --- | ---: |
| user | `POST /users`→`user:create`；`DELETE /users/{id}`→`user:delete`；`PUT /users/{id}/roles`→`user:assign-role` | 3 |
| role | `POST /roles`→`role:create`；`PUT /roles/{id}`→`role:update`；`DELETE /roles/{id}`→`role:delete`；`PUT /roles/{id}/permissions`→`role:assign-permission` | 4 |
| permission | `POST /permissions`→`permission:create`；`PUT /permissions/{id}`→`permission:update`；`DELETE /permissions/{id}`→`permission:delete` | 3 |
| provider | `POST /providers`→`provider:create`；`PUT /providers/{id}`→`provider:update`；`DELETE /providers/{id}`→`provider:delete`；`POST /providers/{id}/test`→`provider:test` | 4 |
| model | `POST /models`→`model:create`；`PUT /models/{id}`→`model:update`；`DELETE /models/{id}`→`model:delete` | 3 |
| prompt | `POST /prompts`→`prompt:create`；`PUT /prompts/{id}`→`prompt:update`；`DELETE /prompts/{id}`→`prompt:delete`；`POST /prompts/{id}/publish`→`prompt:publish`；`POST /prompts/{id}/rollback`→`prompt:rollback` | 5 |
| knowledge | `POST /knowledge-bases`→`knowledge:create`；`PUT /knowledge-bases/{id}`、`PUT /knowledge-bases/{id}/config`、`PUT /knowledge-bases/{id}/segments/{sid}`→`knowledge:update`；`DELETE /knowledge-bases/{id}`、`DELETE .../documents/{did}`、`DELETE .../segments/{sid}`→`knowledge:delete`；`POST .../documents`、`POST .../documents/{did}/retry`→`knowledge:upload`；`POST .../retrieval-test`→`knowledge:test` | 10 |
| tool | `POST /tools`→`tool:create`；`PUT /tools/{id}`、`POST /tools/{id}/enable`、`POST /tools/{id}/disable`→`tool:update`；`DELETE /tools/{id}`→`tool:delete`；`POST /tools/{id}/test`→`tool:test` | 6 |
| agent | `POST /agents`→`agent:create`；`PUT /agents/{id}`→`agent:update`；`DELETE /agents/{id}`→`agent:delete`；`POST /agents/{id}/start`、`/stop`、`/publish`→`agent:publish`；`POST /agents/{id}/rollback`→`agent:rollback` | 7 |
| **合计** | | **45** |

### 2.4 只读接口清单（operator 应 HTTP 200）

`/api/v1` 下共 27 个 GET 接口：

- user（4）：`/users`、`/users/search`、`/users/{id}`、`/users/{id}/roles`
- role（3）：`/roles/`、`/roles/search`、`/roles/{id}`
- permission（3）：`/permissions/`、`/permissions/search`、`/permissions/{id}`
- provider（2）：`/providers`、`/providers/{id}`
- model（2）：`/models`、`/models/{id}`
- prompt（3）：`/prompts`、`/prompts/{id}`、`/prompts/{id}/versions`
- knowledge（5）：`/knowledge-bases`、`/knowledge-bases/{id}`、`/knowledge-bases/{id}/documents`、`/knowledge-bases/{id}/documents/{did}/segments`、`/knowledge-bases/{id}/segments`
- tool（2）：`/tools`、`/tools/{id}`
- agent（3）：`/agents`、`/agents/{id}`、`/agents/{id}/versions`

---

## 3. 用例清单

| 用例 | 覆盖点 | 用例数 | 结果 |
| --- | --- | ---: | --- |
| `test_protected_endpoint_rejects_unauthenticated` | `/users`、`/auth/me`、`/users/me` × 无 token / 非法 token / 过期 token / 错误认证方案 / 禁用用户 → 401，body `{code:401,message,data:null}` | 15 | 通过 |
| `test_disabled_user_message` | 禁用用户 → 401 且 message 为“账号已被禁用” | 1 | 通过 |
| `test_captcha_is_public` | 无 token 访问 `GET /captcha` → 200，返回 key 与 base64 图片 | 1 | 通过 |
| `test_health_is_public` | 无 token 访问 `/health` → 200 | 1 | 通过 |
| `test_operator_forbidden_on_write_endpoints` | 9 个业务模块 45 个写接口 → 403，`message` 含 `无权限：<权限码>` | 45 | 通过 |
| `test_operator_can_access_readonly_endpoints` | 27 个只读 GET 接口 → HTTP 200（允许 body 业务错误码） | 27 | 通过 |
| `test_unauthenticated_write_is_401_not_403` | 未登录调用写接口 → 401 优先于 403 | 4 | 通过 |
| `test_logged_in_operator_can_read_own_profile` | operator 访问 `/users/me`、`/auth/me` → 200 | 2 | 通过 |
| `test_me_structure` | `/auth/me` 字段完整性；角色项 `{id,code,name}` | 1 | 通过 |
| `test_admin_me_has_all_permissions` | admin 返回全部 46 个权限码 | 1 | 通过 |
| `test_operator_me_has_only_readonly_permissions` | operator 返回 10 个只读权限码且有序 | 1 | 通过 |
| `test_superuser_without_role_has_empty_permissions` | 无角色超管 `permissions=[]`、`roles=[]`、`is_superuser=true` | 1 | 通过 |
| `test_wildcard_user_permissions` | `wild` 用户 `permissions=["agent:*"]` | 1 | 通过 |
| `test_me_requires_login` | 未登录访问 `/auth/me` → 401 | 1 | 通过 |
| `test_superuser_bypasses_permission_checks` | 无角色超管访问 `GET /users`、`GET /agents`、`POST /users` 均不被 401/403 拦截 | 3 | 通过 |
| `test_module_wildcard_grants_agent_access` | `agent:*` 放行 `GET /agents`、`GET /agents/{id}`、`POST /agents` | 3 | 通过 |
| `test_module_wildcard_does_not_grant_other_modules` | `agent:*` 不放行 user/role/tool 模块 → 403 | 3 | 通过 |
| `test_wildcard_forbidden_message_contains_required_code` | 越权消息精确包含 `无权限：user:list` | 1 | 通过 |
| `test_superuser_without_role_still_has_no_permission_codes` | 超管豁免先于权限码判定，零权限仍放行 | 1 | 通过 |
| **合计** | | **119** | **全部通过** |

---

## 4. 执行命令与输出摘要

执行命令：

```bash
cd D:/zip解压
./.venv/Scripts/python.exe -m pytest test/rbac -v
```

输出摘要（最终执行）：

```text
platform win32 -- Python 3.13.8, pytest-9.0.2, pluggy-1.6.0
configfile: pytest.ini
plugins: anyio-4.12.1, asyncio-1.3.0
collected 119 items
...
============================= 119 passed in 4.61s =============================
```

| 指标 | 数值 |
| --- | ---: |
| 收集用例 | 119 |
| 通过 | 119 |
| 失败 | 0 |
| 错误 | 0 |
| 跳过 | 0 |
| 通过率 | 100% |
| 耗时 | 4.61s |

pytest 配置（仓库根目录 `pytest.ini`）：

```ini
[pytest]
asyncio_mode = auto
asyncio_default_fixture_loop_scope = function
testpaths = test/rbac
```

---

## 5. 关键验证结论

### 5.1 401（未认证）语义

- 缺少 `Authorization`、非法 token、过期 token、错误认证方案（`Basic`）、用户被禁用，五种场景在 3 个受保护端点上全部返回 **HTTP 401**；
- 响应体统一为 `{code: 401, message: <非空>, data: null}`；
- 已验证未登录访问写接口返回 **401 而非 403**，即登录态校验先于权限校验；
- 用户不存在（token 中 `sub` 指向不存在用户）同样落入 401 分支（由实现覆盖）。

### 5.2 403（无权限）语义

- operator 用户（10 项只读权限）对全部 **45 个写接口**均返回 **HTTP 403**；
- 响应体 `code=403`、`data=null`，`message` 精确包含缺失权限码，例如 `无权限：user:create`；
- 即使路径参数指向不存在的资源（如 `DELETE /users/1`、`POST /prompts/1/publish`），仍在权限校验阶段返回 403 而非 401 或业务 404，说明鉴权先于资源查找。

### 5.3 只读接口放行

- operator 对 **27 个只读 GET 接口全部返回 HTTP 200**；
- 其中 6 个详情接口因种子库未写入对应业务实体，返回 HTTP 200 + 业务错误码（`providers/1`→40002、`models/1`→41003、`prompts/1`→42001、`knowledge-bases/1`→43001、`tools/1`→44002、`agents/1`→45001），符合“允许业务错误码但 HTTP 200”的约定，不影响鉴权结论。

### 5.4 超管豁免

- `norole` 用户 `is_superuser=true` 且无任何角色、`permissions=[]`；
- 访问 `GET /users`、`GET /agents`、`POST /users` 均未被 401/403 拦截，证明 `require_permission` 中“超管豁免先于权限码匹配”的分支生效。

### 5.5 模块通配权限

- `wild` 用户仅持有 `agent:*`，可访问 `GET /agents`、`GET /agents/{id}`、`POST /agents`；
- 访问 user/role/tool 模块返回 403，`message` 为 `无权限：user:list`（等），证明通配仅限同模块，不会跨模块放大权限。

### 5.6 `/auth/me` 返回结构

- 字段完整：`{id, username, email, is_active, is_superuser, roles[], permissions[]}`；
- 角色项结构：`{id, code, name}`；
- admin：46 个权限码，含 `user:create`、`role:assign-permission`、`agent:rollback`；
- ops：恰好 10 个只读权限码，且按字典序排序；
- norole（超管无角色）：`permissions=[]`、`roles=[]`、`is_superuser=true`；
- wild：`permissions=["agent:*"]`、角色 `wildcard`；
- 接口仅要求登录，operator 可正常访问；未登录返回 401。

---

## 6. 遗留问题与建议

1. **业务实体种子缺失**：本次测试聚焦授权，仅播种权限/角色/用户；providers、models、prompts、knowledge-bases、tools、agents 的详情接口因此返回业务错误码（HTTP 200）。如需验证这些模块 CRUD 成功路径，建议后续复用 `init_data` 的业务种子数据扩充测试库。
2. **登录链路未做端到端覆盖**：当前令牌由 `encode_jwt` 直接签发，未覆盖“验证码 → 密码校验 → 签发 token”的完整登录流程。建议补充 `POST /auth/login` 集成用例（fakeredis 可直接使用）。
3. **权限映射缺少自动化巡检**：写接口权限码由各 `api.py` 手工挂载，新增路由时易遗漏。建议增加一条静态检查用例，断言所有非 GET 路由均存在 `require_permission` 依赖，或集中维护路由-权限码映射表。
4. **路径风格不统一**：部分集合接口为无尾斜杠（如 `POST /roles`），部分列表接口为带尾斜杠（`GET /roles/`），客户端易出现 405/307。建议统一路由风格。
5. **通配层级**：当前仅支持单模块 `<module>:*`，不支持全局 `*`；超管是唯一的全局放行方式。若未来需要“全局只读”等角色，需扩展 `require_permission` 的匹配策略。
6. **错误码粒度**：401/403 响应体 `code` 与 HTTP 状态码相同，前端难以区分“token 过期”“用户禁用”“权限缺失”等细分原因。建议后续引入细分业务码，同时保持 HTTP 状态语义不变。
7. **并发与性能**：本次为功能级单元测试，未覆盖高并发下权限查询、`selectin` 预加载性能等场景，可在集成测试阶段补充。

---

## 附录：测试文件清单

```text
pytest.ini
test/rbac/__init__.py
test/rbac/conftest.py
test/rbac/test_unauthorized.py
test/rbac/test_authorization.py
test/rbac/test_auth_me.py
test/rbac/test_wildcard_superuser.py
docs/implements/rbac/unit-test-report.md
```
