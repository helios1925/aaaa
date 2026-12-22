# 后端 RBAC 授权 · 单元测试用例

> 模块：辰光 Agent 平台后端 RBAC 授权
> 测试框架：pytest 9.0.2 + pytest-asyncio（`asyncio_mode = auto`）
> 测试代码位置：`test/rbac/`
> 用例总数：173（9 个测试文件，全部位于 `test/rbac/`）
> 数据库：内存 SQLite（`sqlite+aiosqlite://` + `StaticPool`，每个用例独立建库）
> 缓存：fakeredis（登录相关用例）

---

## 1. 新增：RBACService 纯函数（`test/rbac/test_rbac_service.py`，15 例）

不依赖数据库与 HTTP，只验证授权判定的领域规则。

| 编号 | 用例 | 前置条件 | 步骤 | 预期结果 |
|---|---|---|---|---|
| S-01 | 多角色权限并集 | 用户拥有两个角色，权限分别为 `{agent:list, agent:read}` 与 `{agent:list, tool:list}` | 调用 `RBACService.effective_codes(user)` | 返回 `{agent:list, agent:read, tool:list}`，自动去重 |
| S-02 | 超管豁免 | `is_superuser = true`，无任何角色 | `RBACService.can(user, "agent:delete")` | 返回 `superuser` |
| S-03 | 精确码放行 | 角色含 `agent:create` | `can(user, "agent:create")` | 返回 `exact` |
| S-04 | 模块通配放行 | 角色含 `agent:*` | `can(user, "agent:delete")` | 返回 `wildcard` |
| S-05 | 通配不跨模块 | 角色含 `agent:*` | `can(user, "tool:list")` | 返回 `None`（拒绝） |
| S-06 | 无角色默认拒绝 | 用户无任何角色 | `effective_codes` 与 `can(user, "agent:list")` | 空集合；`None` |
| S-07 | ensure 放行返回用户 | 角色含 `agent:list` | `RBACService.ensure(user, "agent:list")` | 返回原 `user` 对象 |
| S-08 | ensure 拒绝抛 403 | 角色仅含 `agent:list` | `ensure(user, "agent:create")` | 抛 `ForbiddenException`，`message` 含 `agent:create`，`http_status == 403` |
| S-09 | 权限码解析 `user:create` | — | `PermissionCode.parse("user:create")` | `module == "user"`，`wildcard == "user:*"` |
| S-10 | 权限码解析 `agent:rollback` | — | 同上 | `module == "agent"`，`wildcard == "agent:*"` |
| S-11 | 权限码解析 `knowledge:upload` | — | 同上 | `module == "knowledge"`，`wildcard == "knowledge:*"` |
| S-12 | 空字符串非法 | — | `parse("")` | 抛 `ValueError` |
| S-13 | 缺少分隔符非法 | — | `parse("agent")` | 抛 `ValueError` |
| S-14 | 缺少模块名非法 | — | `parse(":list")` | 抛 `ValueError` |
| S-15 | 缺少动作名非法 | — | `parse("agent:")` | 抛 `ValueError` |

## 2. 新增：RBACRepository 数据访问（`test/rbac/test_rbac_repository.py`，5 例）

以 `RBACRepository` 直接查询种子数据库，验证联表查询结果与权限即时生效。

| 编号 | 用例 | 步骤 | 预期结果 |
|---|---|---|---|
| R-01 | admin 拥有全部权限码 | 查询用户 1（admin）的权限码 | 等于 `PERM_DEFS` 中全部权限码集合 |
| R-02 | operator 仅只读 | 查询用户 2（operator） | 等于 `OPERATOR_READONLY_PERMS`（10 个） |
| R-03 | 无角色用户 | 查询用户 3（无角色） | 返回空集合，不报错 |
| R-04 | 通配码原样返回 | 查询用户 4（仅 `agent:*`） | 返回 `{"agent:*"}`，由服务层负责匹配 |
| R-05 | 权限回收即时生效 | 删除 operator 角色的 `agent:list` 授权后再次查询 | 第一次查询包含该码；提交删除后第二次查询不包含 |

## 3. 新增：权限自检与即时生效（`test/rbac/test_rbac_api.py`，18 例）

接口：`POST /api/v1/rbac/check`，仅需登录，请求体 `{"code": "<模块>:<动作>"}`。
`code` 既可以是具体动作（`agent:list`），也可以是模块通配码（`agent:*`）。

| 编号 | 用例 | 请求用户 | 请求权限码 | 预期结果 |
|---|---|---|---|---|
| A-01 | 超管任意码放行 | admin | `agent:delete` | `allowed=true`，`matched_by=superuser` |
| A-02 | 精确码放行 | ops | `agent:list` | `allowed=true`，`matched_by=exact` |
| A-03 | 写权限拒绝 | ops | `agent:create` | `allowed=false`，`matched_by=null` |
| A-04 | 通配码放行 | wild | `agent:delete` | `allowed=true`，`matched_by=wildcard` |
| A-05 | 通配不跨模块 | wild | `tool:list` | `allowed=false`，`matched_by=null` |
| A-06 | 多角色并集（只读） | multi | `agent:list` | `allowed=true`，`matched_by=exact` |
| A-07 | 多角色并集（写） | multi | `agent:create` | `allowed=true`，`matched_by=exact` |
| A-08 | 未登录返回 401 | 无令牌 | `agent:list` | HTTP 401，body `code=401` |
| A-09 | 空权限码 | admin | `""` | HTTP 422 |
| A-10 | 缺少分隔符 | admin | `agent` | HTTP 422 |
| A-11 | 缺少模块名 | admin | `:list` | HTTP 422 |
| A-12 | 缺少动作名 | admin | `agent:` | HTTP 422 |
| A-13 | 大小写非法 | admin | `Agent:List` | HTTP 422 |
| A-14 | 通配码本身命中 | wild | `agent:*` | `allowed=true`，`matched_by=exact` |
| A-15 | 通配码本身未命中 | ops | `agent:*` | `allowed=false`，`matched_by=null` |
| A-16 | 撤销权限后下一次请求 403 | ops | 先 `GET /agents` 得 200；删除 operator 的 `agent:list` 授权后再次请求 | 第一次 200；删除后同一令牌返回 403，`message=无权限：agent:list` |
| A-17 | 无权限普通用户默认拒绝 | plain（无角色、非超管） | `agent:list` | `allowed=false`，`is_superuser=false` |
| A-18 | 授权后同一令牌放行 | plain | 先 `GET /agents` 得 403；绑定 `agent:list` 角色后再次请求 | 第一次 403；绑定后同一令牌返回 200（PRD 15.2） |

## 4. 新增：受保护路由授权声明巡检（`test/rbac/test_rbac_route_audit.py`，16 例）

| 编号 | 用例 | 步骤 | 预期结果 |
|---|---|---|---|
| T-01 | 白名单外路由必须声明权限码 | 遍历 `app.routes`，排除公开接口与仅登录接口 | 不存在未声明权限码的 `/api/v1` 路由 |
| T-02 | 声明的权限码必须在种子目录 | 读取每个路由的 `permission_code` | 全部存在于 `init_data.PERM_DEFS` 的 47 个码中 |
| T-03～T-15 | 路由与权限码映射抽样 | 逐条核对 13 个代表性路由（读写分离、测试类独立成码、启停归入更新/发布） | 与 PRD 5.2 映射一致，见下表 |
| T-16 | 权限目录码必须全部被使用 | 反向比较路由声明的码与 47 项目录 | 目录中不存在“没有任何接口使用”的权限码 |

抽样映射：

| 方法 | 路径 | 期望权限码 |
|---|---|---|
| GET | `/api/v1/agents` | `agent:list` |
| GET | `/api/v1/agents/{agent_id}` | `agent:read` |
| GET | `/api/v1/agents/{agent_id}/versions` | `agent:read` |
| POST | `/api/v1/agents/{agent_id}/start` | `agent:publish` |
| POST | `/api/v1/agents/{agent_id}/rollback` | `agent:rollback` |
| GET | `/api/v1/providers` | `provider:list` |
| POST | `/api/v1/providers/{provider_id}/test` | `provider:test` |
| POST | `/api/v1/tools/{tool_id}/disable` | `tool:update` |
| POST | `/api/v1/prompts/{prompt_id}/publish` | `prompt:publish` |
| POST | `/api/v1/knowledge-bases/{kb_id}/documents` | `knowledge:upload` |
| PUT | `/api/v1/knowledge-bases/{kb_id}/segments/{seg_id}` | `knowledge:update` |
| PUT | `/api/v1/users/{user_id}/roles` | `user:assign-role` |
| PUT | `/api/v1/roles/{role_id}/permissions` | `role:assign-permission` |

## 5. 回归：既有授权用例（119 例）

以上 9 个测试文件全部位于 `test/rbac/`。`pytest.ini` 已设置 `testpaths = test`，因此裸执行 `pytest` 只收集仓库内测试：213 例（173 + `test/assistant/` 31 + `test/` 根目录历史用例 9 例），其中 211 passed、2 failed（既有外部依赖问题，见测试报告 3.2）。

以下用例在本次重构前已存在，用于保证重构不改变既有行为。

| 编号段 | 文件 | 数量 | 覆盖内容 |
|---|---|---:|---|
| M-01～M-06 | `test_auth_me.py` | 6 | `GET /auth/me` 结构、admin 47 码、operator 11 码、超管无角色空数组、通配用户、未登录 401 |
| Z-01～Z-78 | `test_authorization.py` | 78 | operator 对 9 个模块全部写接口的 403、只读接口放行、未登录写操作 401、本人资料可读 |
| P-01～P-06 | `test_precise_permission_allow.py` | 6 | 精确码放行与越权拒绝、多角色并集、多角色 `/auth/me`、登录失败保持 200 + 业务码 |
| U-01～U-18 | `test_unauthorized.py` | 18 | 受保护接口缺令牌/非法令牌/过期令牌 401、禁用账号提示、验证码与 `/health` 公开 |
| W-01～W-11 | `test_wildcard_superuser.py` | 11 | 超管绕过全部接口、`agent:*` 通配放行、通配不跨模块、403 消息含所需权限码、超管无角色无权限码 |

## 6. 规则覆盖矩阵

| 授权规则 | 覆盖用例 |
|---|---|
| 超管豁免 | S-02、A-01、W-01～W-06 |
| 精确权限码 | S-03、A-02、A-06、A-07、P-01 |
| 模块通配码 `模块:*` | S-04、S-05、A-04、A-05、W-07～W-09 |
| 多角色权限并集 | S-01、A-06、A-07、P-05 |
| 默认拒绝 | S-05、S-06、A-03、A-05、A-17、Z-01～Z-78 |
| 权限授予后同一令牌放行 | A-18 |
| 权限即时生效 | A-16（业务接口端到端）、R-05（仓库查询） |
| 未认证 401 与无权限 403 的区分 | A-08、U-01～U-18、Z-01～Z-78 |
| 非法权限码入参校验 | A-09～A-13、S-12～S-15 |
| 通配码可作为查询目标 | A-14、A-15（A-15 即“持有具体码但未持有通配码”时查询 `agent:*` 返回 false） |
| 白名单外路由必须声明权限码 | T-01、T-02、T-03～T-15 |
| 权限目录码必须全部被接口使用 | T-16 |

## 7. 未覆盖与已知缺口

- 未覆盖真实 MySQL：所有用例运行在内存 SQLite 上，MySQL 方言差异（如 `BIGINT` 自增变体）由 `8d3bf9e` 单独修复，未在本套用例中回归。
- 未覆盖真实 Redis：登录链路使用 fakeredis，验证码过期与并发行为未验证。
- 未覆盖并发场景：业务接口在请求开始时由 `get_current_user` 加载用户与角色，权限回收从下一次请求起生效；请求处理途中权限被回收的行为未测试。
- 未覆盖前端联动：前端菜单/按钮的权限显隐由 `docs/test/frontend/` 覆盖，本套用例只验证后端判定。
- `/rbac/check` 的响应未覆盖 HTTP 缓存/限流，当前无该能力。
