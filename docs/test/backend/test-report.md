# 后端 RBAC 授权 · 单元测试报告

| 项目 | 内容 |
|---|---|
| 模块 | 辰光 Agent 平台后端 RBAC 授权（`src/modules/rbac/`） |
| 报告日期 | 2026-12-22 |
| 测试类型 | 单元测试 + 数据访问测试 + 接口测试 + 回归测试 |
| 测试框架 | pytest 9.0.2 + pytest-asyncio 1.3.0（`asyncio_mode = auto`） |
| 测试代码 | `test/rbac/`（9 个测试文件） |
| 用例总数 | 173 |
| 结果 | **RBAC 子集：173 passed，0 failed，通过率 100%** |
| 全量结果 | 211 passed，2 failed（均为改动前已存在的外部依赖问题，见 3.2） |
| 执行命令 | `.venv/Scripts/python.exe -m pytest test/rbac -q` |
| 执行耗时 | 约 5.8 秒 |

> 范围说明：第 2、3.1 节的“全部通过”仅指 `test/rbac/` 子集；全量 `pytest` 的 2 个失败与本次改动无关，详见 3.2。

---

## 1. 测试环境

| 项目 | 版本 / 配置 |
|---|---|
| Python | 3.13.8 |
| FastAPI | 0.135.1 |
| SQLAlchemy | 2.0.48（async） |
| Pydantic | 2.12.5 |
| httpx | 0.28.1（`ASGITransport` 直连应用） |
| pytest | 9.0.2 |
| 数据库 | 内存 SQLite（`sqlite+aiosqlite://`，`StaticPool`，每例独立建库） |
| 缓存 | fakeredis（登录链路） |
| 配置 | `pytest.ini`：`asyncio_mode = auto`、`asyncio_default_fixture_loop_scope = function`、`testpaths = test` |
| 夹具 | `test/rbac/conftest.py`：`api`（HTTP 客户端 + 种子上下文）、`api_with_db`（额外暴露会话工厂）、`db_session`（数据访问测试会话） |

> 说明：`api` 通过 `app.dependency_overrides` 注入独立会话与 fakeredis，不读写本地 `chenguang.db`，也不会访问 MySQL / Redis / MinIO。

## 2. 测试范围与结果

| 测试文件 | 用例数 | 覆盖内容 | 结果 |
|---|---:|---|---|
| `test_rbac_service.py` | 15 | 权限并集、超管豁免、精确码、通配码、默认拒绝、`ensure` 403、权限码解析与非法输入 | 通过 |
| `test_rbac_repository.py` | 5 | 联表查询权限码、无角色、通配码原样返回、权限回收即时生效 | 通过 |
| `test_rbac_api.py` | 18 | `POST /rbac/check` 放行/拒绝/未登录 401/非法码 422/通配码查询；撤销权限后 403、授权后 200 的端到端用例 |
| `test_rbac_route_audit.py` | 16 | 白名单外路由必须声明权限码、权限码双向校验（目录与路由互相覆盖）、13 条路由映射抽样 | 通过 |
| `test_auth_me.py` | 6 | `/auth/me` 结构与权限集合 | 通过 |
| `test_authorization.py` | 78 | operator 对 9 个模块写接口 403、只读接口放行、未登录 401 | 通过 |
| `test_precise_permission_allow.py` | 6 | 精确码放行、多角色并集、登录失败业务码 | 通过 |
| `test_unauthorized.py` | 18 | 缺令牌/非法/过期 401、禁用账号、公开接口 | 通过 |
| `test_wildcard_superuser.py` | 11 | 超管绕过、通配放行、通配不跨模块、403 消息 | 通过 |
| **合计** | **173** | | **全部通过** |

> 新增用例 54 个（服务 15 + 数据访问 5 + 接口 18 + 路由巡检 16），回归既有用例 119 个。

## 3. 执行输出

### 3.1 RBAC 模块

```text
$ .venv/Scripts/python.exe -m pytest test/rbac -q
........................................................................ [ 41%]
........................................................................ [ 83%]
.............................                                            [100%]
173 passed in 6.10s
```

### 3.2 全量后端测试

```text
$ .venv/Scripts/python.exe -m pytest -q
2 failed, 211 passed in 39.36s
```

`pytest.ini` 已设置 `testpaths = test`，全量口径为仓库内测试 213 例（`test/rbac/` 173 + `test/assistant/` 31 + `test/` 根目录历史用例 9），其中 211 passed、2 failed。设置前裸跑会额外收集工作区中未纳入版本管理的 `002/` 第三方 skills 目录，结果不可复现，故不再作为口径。

两个失败用例与本次改动无关，均为改动前已存在的问题：

| 失败用例 | 原因 | 与本次改动的关系 |
|---|---|---|
| `test/test_file_uploader.py::test_upload` | `MaxRetryError`：本地未启动 MinIO 服务 | 无关；该用例依赖外部 MinIO |
| `test/test_jwt.py::test_my_token` | `token已经过期`：用例中硬编码的 JWT 已过期 | 无关；`jwt_utils.py` 仅删除调试输出，未改算法与密钥 |

## 4. 静态检查与冒烟验证

| 检查 | 命令 | 结果 |
|---|---|---|
| 语法编译 | `python -m compileall src/modules/rbac` | 通过 |
| 代码规范 | `python -m ruff check src/modules/rbac src/core/deps.py src/modules/auth/service.py --line-length 100` | 仅 6 处 `B008`（FastAPI `Depends(...)` 作为参数默认值），为项目既有写法，判定为可接受 |
| 路由审计 | 导入 `src.main:app` 并枚举全部 `/api/v1` 路由 | 白名单外 74 个业务路由全部声明权限码，且权限码均在 47 项目录内（已固化为 `test_rbac_route_audit.py`） |
| 路由注册 | 导入 `src.main:app` 并枚举路由 | `/api/v1/rbac/check` 已注册 |
| OpenAPI | `app.openapi()` | 生成成功且包含 `/api/v1/rbac/check` |

> 项目未安装 ruff / black / mypy 作为依赖；本次通过临时安装 ruff 完成检查，未写入 `requirements.txt`。`mypy --strict` 未执行，原因是既有代码库未启用类型检查，全量严格模式会引入大量与本次改动无关的报错。
>
> 结论：新增代码除 `B008` 外无 ruff 告警，`B008` 是 FastAPI 在参数默认值中调用 `Depends` 的既有写法；类型安全未通过 mypy 验证，只能视为“未检查”，不能视为“已通过”。

## 5. 关键结论

1. **授权判定集中到单一实现**：`require_permission`、`/auth/me`、`/rbac/check` 三条路径都调用 `RBACService`，不再各自维护通配与超管逻辑。
2. **行为兼容**：既有 119 个授权用例在重构后全部通过，接口路径、响应结构与 401/403 语义未变。
3. **两条判定路径的“即时生效”机制不同但结果一致**：
   - 业务接口：`get_current_user` 在每次请求开始时从数据库加载用户及其角色权限（`selectin`），因此角色/权限变更从下一次请求起生效；
   - `/rbac/check`：额外通过 `RBACRepository.get_permission_codes` 联表查询最新权限码，不依赖本次请求已加载的快照；
   - A-16 端到端验证：撤销 operator 的 `agent:list` 后，同一令牌的下一次 `GET /agents` 立即返回 403；R-05 从仓库层验证同一行为。
4. **入参校验前移**：非法权限码在 Pydantic 层被拒绝（422），不会进入判定逻辑；`agent:*` 这类通配码可作为查询目标（A-14、A-15）。
5. **超管不查库**：`/rbac/check` 对超管直接返回 `matched_by=superuser`，避免一次无意义查询。
6. **默认拒绝可回归**：T-01/T-02 遍历全部路由，保证白名单外的 74 个业务路由都声明了权限码，且权限码都在 47 项目录内；T-03～T-15 抽样核对映射。

## 6. 已知限制与后续建议

- 测试只覆盖内存 SQLite；建议在 CI 中增加 MySQL 8 的兼容性任务（至少跑一次 `alembic upgrade head` + 授权用例）。
- 登录链路的验证码、密码校验使用 fakeredis；真实 Redis 的过期与并发行为未覆盖。
- 未验证权限在请求处理途中被回收的边界情况；当前语义为“请求开始时读库”。
- 建议后续为 `/rbac/check` 增加访问频率限制，避免被用于权限探测（当前无该能力，属新需求）。
