# 04 测试覆盖与结果摘要

> 历史快照（2026-12-21）：本文记录 RBAC 后端首次交付时的 119 例口径。最新用例与结果见 [docs/test/backend/test-cases.md](../../test/backend/test-cases.md) 与 [test-report.md](../../test/backend/test-report.md)。
> 文档版本：v1.0（2026-12-21）
> 完整测试报告：[unit-test-report.md](unit-test-report.md)
> 测试目录：`test/rbac/`
> 结论：**119 个用例全部通过（119 passed，0 failed，通过率 100%）**

---

## 1. 执行结果

本次文档编写时复跑：

```bash
cd D:/zip解压
./.venv/Scripts/python.exe -m pytest test/rbac -q
```

输出摘要：

```text
........................................................................ [ 63%]
.........................................                                [100%]
119 passed in 4.61s
```

`unit-test-report.md` 记录的执行环境与结果：

| 项 | 值 |
| --- | --- |
| Python | 3.13.8 |
| 解释器 | `D:/zip解压/.venv/Scripts/python.exe` |
| pytest | 9.0.2 |
| pytest-asyncio | 1.3.0（`asyncio_mode = auto`） |
| httpx | 0.28.1（`AsyncClient` + `ASGITransport`） |
| 数据库 | 内存 SQLite（`sqlite+aiosqlite://` + `StaticPool`） |
| 用例总数 | 119 |
| 通过 | 119 |
| 失败/错误/跳过 | 0 / 0 / 0 |
| 通过率 | 100% |
| 报告记录耗时 | 4.61s |

复跑耗时与报告记录略有差异，属于正常环境波动，不影响结论。

---

## 2. 测试文件清单

| 文件 | 用例数 | 覆盖范围 |
| --- | ---: | --- |
| `test/rbac/__init__.py` | — | 包标记 |
| `test/rbac/conftest.py` | — | 公共夹具：内存库、种子数据、HTTP 客户端、令牌工厂 |
| `test/rbac/test_unauthorized.py` | 18 | 未认证 401、禁用用户、公开接口 |
| `test/rbac/test_authorization.py` | 78 | 45 个写接口 403、27 个只读接口放行、401 优先级、登录态接口 |
| `test/rbac/test_precise_permission_allow.py` | 6 | 精确权限放行、多角色权限并集、登录失败 HTTP 200 + 业务码 |
| `test/rbac/test_auth_me.py` | 6 | `/auth/me` 返回结构、各角色权限集合 |
| `test/rbac/test_wildcard_superuser.py` | 11 | 超管豁免、`agent:*` 通配、越权提示 |
| **合计** | **119** | |

配置文件：`pytest.ini`（`testpaths = test/rbac`、`asyncio_mode = auto`）。

---

## 3. 测试隔离与种子

- 每个用例创建独立的内存 SQLite 引擎，执行 `Base.metadata.create_all`；
- 通过 `app.dependency_overrides[get_db]` 注入测试会话，结束后清理 override 并 `engine.dispose()`；
- 种子数据复用 `init_data.PERM_DEFS`（46 项）与 `init_data.OPERATOR_READONLY_PERMS`（10 项），保证测试与生产初始化同源；
- 额外创建 `agent:*` 通配权限与 `wildcard` 角色；
- 用户：`admin`（超管 + admin 角色）、`ops`（operator 角色）、`norole`（超管、无角色）、`wild`（仅 `agent:*`）、`disabled`（禁用用户）；
- 访问令牌由 `src.utils.jwt_utils.encode_jwt` 签发；过期令牌使用 `jwt.encode` 手工构造；
- 不依赖 MySQL / Redis / MinIO，可离线运行。

---

## 4. 关键验证结论

### 4.1 401 语义

- 缺少 `Authorization`、非法 token、过期 token、错误认证方案（`Basic`）、用户被禁用，五类场景在 3 个受保护端点上全部返回 **HTTP 401**；
- 响应体统一为 `{code: 401, message: <非空>, data: null}`；
- 未登录访问写接口返回 **401 而非 403**，证明登录态校验先于权限校验；
- 用户不存在（token 的 `sub` 指向不存在用户）同样落入 401 分支。

### 4.2 403 语义

- operator 用户（10 项只读权限）对全部 **45 个写接口**均返回 **HTTP 403**；
- `message` 精确包含缺失权限码，例如 `无权限：user:create`；
- 即使路径参数指向不存在的资源，仍在权限校验阶段返回 403，说明鉴权先于资源查找；
- 403 不清空登录态（后端无状态，前端按约定处理）。

### 4.3 只读接口放行

- operator 对 **27 个只读 GET 接口全部返回 HTTP 200**；
- 其中 6 个详情接口因测试库未写入对应业务实体，返回 HTTP 200 + 业务错误码（`providers/1`→40002、`models/1`→41003、`prompts/1`→42001、`knowledge-bases/1`→43001、`tools/1`→44002、`agents/1`→45001）；
- 这符合“允许业务错误码但 HTTP 200”的约定，不影响鉴权结论。

### 4.4 超管豁免

- `norole` 用户 `is_superuser=true` 且无任何角色、`permissions=[]`；
- 访问 `GET /users`、`GET /agents`、`POST /users` 均未被 401/403 拦截；
- 证明超管豁免先于权限码匹配。

### 4.5 模块通配

- `wild` 用户仅持有 `agent:*`，可访问 `GET /agents`、`GET /agents/{id}`、`POST /agents`；
- 访问 user/role/tool 模块返回 403，`message` 为 `无权限：user:list` 等；
- 证明通配仅限同模块，不会跨模块放大权限。

### 4.6 `/auth/me`

- 字段完整：`{id, username, email, is_active, is_superuser, roles[], permissions[]}`；
- 角色项结构：`{id, code, name}`；
- admin：46 个权限码，含 `user:create`、`role:assign-permission`、`agent:rollback`；
- ops：恰好 10 个只读权限码，且按字典序排序；
- norole（超管无角色）：`permissions=[]`、`roles=[]`、`is_superuser=true`；
- wild：`permissions=["agent:*"]`；
- 接口仅要求登录，operator 可正常访问；未登录返回 401。

---

## 5. 用例清单

| 用例 | 覆盖点 | 用例数 | 结果 |
| --- | --- | ---: | --- |
| `test_protected_endpoint_rejects_unauthenticated` | `/users`、`/auth/me`、`/users/me` × 无 token / 非法 token / 过期 token / 错误认证方案 / 禁用用户 → 401 | 15 | 通过 |
| `test_disabled_user_message` | 禁用用户 → 401 且 message 为“账号已被禁用” | 1 | 通过 |
| `test_captcha_is_public` | 无 token 访问 `GET /captcha` → 200 | 1 | 通过 |
| `test_health_is_public` | 无 token 访问 `/health` → 200 | 1 | 通过 |
| `test_operator_forbidden_on_write_endpoints` | 9 个模块 45 个写接口 → 403 | 45 | 通过 |
| `test_operator_can_access_readonly_endpoints` | 27 个只读 GET 接口 → 200 | 27 | 通过 |
| `test_unauthenticated_write_is_401_not_403` | 未登录调用写接口 → 401 优先于 403 | 4 | 通过 |
| `test_logged_in_operator_can_read_own_profile` | operator 访问 `/users/me`、`/auth/me` → 200 | 2 | 通过 |
| `test_me_structure` | `/auth/me` 字段完整性 | 1 | 通过 |
| `test_admin_me_has_all_permissions` | admin 返回全部 46 个权限码 | 1 | 通过 |
| `test_operator_me_has_only_readonly_permissions` | operator 返回 10 个只读权限码且有序 | 1 | 通过 |
| `test_superuser_without_role_has_empty_permissions` | 无角色超管 `permissions=[]`、`roles=[]` | 1 | 通过 |
| `test_wildcard_user_permissions` | `wild` 用户 `permissions=["agent:*"]` | 1 | 通过 |
| `test_me_requires_login` | 未登录访问 `/auth/me` → 401 | 1 | 通过 |
| `test_superuser_bypasses_permission_checks` | 无角色超管访问 `/users`、`/agents`、`POST /users` 不被拦截 | 3 | 通过 |
| `test_module_wildcard_grants_agent_access` | `agent:*` 放行 agent 列表/详情/创建 | 3 | 通过 |
| `test_module_wildcard_does_not_grant_other_modules` | `agent:*` 不放行 user/role/tool → 403 | 3 | 通过 |
| `test_wildcard_forbidden_message_contains_required_code` | 越权消息包含 `无权限：user:list` | 1 | 通过 |
| `test_superuser_without_role_still_has_no_permission_codes` | 超管豁免先于权限码判定 | 1 | 通过 |
| **合计** | | **119** | **全部通过** |

---

## 6. 未覆盖与后续测试建议

以下内容来自 `unit-test-report.md` 第 6 节，属于当前测试的边界：

1. **业务实体种子缺失**：测试聚焦授权，未播种 provider/model/prompt/knowledge/tool/agent 业务实体，详情接口只验证到“不被 401/403 拦截”，未验证 CRUD 成功路径。
2. **登录链路未端到端覆盖**：token 由 `encode_jwt` 直接签发，未覆盖“验证码 → 密码校验 → 签发 token”的完整流程；建议补充 `POST /auth/login` 集成用例。
3. **权限映射缺少自动化巡检**：写接口权限码由各 `api.py` 手工挂载，建议增加静态检查，断言所有非 GET 路由都声明了 `require_permission`。
4. **路径风格不统一**：部分集合接口无尾斜杠（如 `POST /roles`），部分列表接口带尾斜杠（如 `GET /roles/`）。
5. **通配层级**：仅支持单模块 `<module>:*`，不支持全局 `*`。
6. **错误码粒度**：401/403 的 `code` 与 HTTP 状态码相同，前端难以区分“token 过期”“用户禁用”“权限缺失”等细分原因。
7. **并发与性能**：未覆盖高并发权限查询与 `selectin` 预加载性能。

---

## 7. 复现方式

```bash
# 安装依赖（如尚未安装）
./.venv/Scripts/python.exe -m pip install -r requirements.txt

# 运行 RBAC 授权测试
./.venv/Scripts/python.exe -m pytest test/rbac -v

# 运行全量测试（如需要）
./.venv/Scripts/python.exe -m pytest test -v
```

测试使用内存数据库，不会修改本地 `chenguang.db`。
