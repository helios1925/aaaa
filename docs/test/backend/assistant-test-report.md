# 智能助手（Chatbot MVP）· 后端测试报告

| 项目 | 内容 |
|---|---|
| 模块 | 智能助手（`src/modules/assistant/`） |
| 报告日期 | 2026-12-22 |
| 测试类型 | 领域服务单元测试 + HTTP 接口测试 |
| 测试框架 | pytest 9.0.2 + pytest-asyncio 1.3.0（`asyncio_mode = auto`） |
| 测试代码 | `test/assistant/`（2 个测试文件 + 1 个夹具文件） |
| 用例总数 | 31 |
| 结果 | **31 passed，0 failed，通过率 100%** |
| 执行命令 | `.venv/Scripts/python.exe -m pytest test/assistant -q` |
| 执行耗时 | 约 0.6 秒 |

---

## 1. 测试环境

| 项目 | 版本 / 配置 |
|---|---|
| Python | 3.13.8 |
| FastAPI | 0.135.1 |
| SQLAlchemy | 2.0.48（async） |
| Pydantic | 2.12.5 |
| openai | 3.74.1 |
| httpx | 0.28.1（`ASGITransport` 直连应用） |
| 数据库 | 内存 SQLite（`sqlite+aiosqlite://`，`StaticPool`，每例独立建库） |
| 上游 | `FakeClient` 通过 `client_factory` 注入，不访问真实网络 |
| 配置 | `pytest.ini`：`asyncio_mode = auto`、`testpaths = test` |

## 2. 测试范围与结果

| 测试文件 | 用例数 | 覆盖内容 | 结果 |
|---|---:|---|---|
| `test_assistant_service.py` | 17 | 裁剪规则（含 20 条边界与首条 assistant）、模型解析、密钥缺失、上游异常映射、空 choices / content=None、`.env` 兜底、配置加载容错 | 通过 |
| `test_assistant_api.py` | 14 | 401/403（含模型列表）、成功对话、模型列表、密钥不外泄、422 校验、裁剪、20002/20003/20001、无模型不 500 | 通过 |
| **合计** | **31** | | **全部通过** |

## 3. 执行输出

### 3.1 智能助手模块

```text
$ .venv/Scripts/python.exe -m pytest test/assistant -q
...............................                                          [100%]
31 passed in 0.74s
```

### 3.2 后端全量

```text
$ .venv/Scripts/python.exe -m pytest -q
2 failed, 211 passed in 39.14s
```

两个失败与本次改动无关，均为既有问题：

| 失败用例 | 原因 |
|---|---|
| `test/test_file_uploader.py::test_upload` | 本地未启动 MinIO |
| `test/test_jwt.py::test_my_token` | 用例中硬编码的 JWT 已过期 |

### 3.3 前端

```text
$ cd app && npm.cmd test -- --run
Test Files  12 passed (12)
Tests       61 passed (61)
```

## 4. 静态检查与构建

| 检查 | 命令 | 结果 |
|---|---|---|
| Python 规范 | `ruff check src/modules/assistant test/assistant --line-length 100` | 7 处 `B008`（FastAPI `Depends`/`require_permission` 作为参数默认值），项目既有写法 |
| 类型检查 | `npx tsc -b` | 新文件无新增类型错误；构建仍被既有 185 个历史错误阻断 |
| 前端打包 | `npx vite build` | 成功（约 4 秒） |

## 5. 关键结论

1. **鉴权生效**：两个接口在无令牌时 401、无 `assistant:chat` 时 403，且菜单/路由由同一权限码控制。
2. **模型解析可控**：默认模型、指定模型、不可用模型、不存在模型、`.env` 兜底、完全无模型六种路径都有用例。
3. **密钥不外泄**：模型列表与对话响应均不含 `sk-test`。
4. **错误语义符合项目约定**：上游失败、缺密钥、无模型均为 HTTP 200 + 业务码；不出现 500。
5. **裁剪可预期**：25 条消息时上游只收到 20 条，响应 `truncated=true`。
6. **无模型路径不返回 500**：在真实加载 `.env`（含大量无关键）的条件下，空模型库返回 `20002`；配置类不再因未知键加载失败。

## 6. 已知限制

- 未对接真实 OpenAI 或兼容端点；不同供应商的 `base_url` 与模型名兼容性需联调确认。
- 未覆盖真实 MySQL、并发、限流与真实超时等待。
- 前端页面测试为组件级（Mock 服务），未做浏览器端到端测试。
