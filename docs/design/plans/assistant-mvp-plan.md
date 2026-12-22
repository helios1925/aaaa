# 智能助手（Chatbot）MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在辰光 Agent 平台内交付一个基于 OpenAI SDK 的简单对话 MVP：登录用户选择平台已配置的模型，发送消息并获得回答。

**Architecture:** 后端新增无数据表的 `src/modules/assistant` 三件套（api / schema / service）与模块级配置；模型与供应商复用既有仓储，密钥只在服务端使用；接口非流式、无状态。前端新增 `/assistant` 页面与 Mock/API 双服务层，权限码 `assistant:chat` 贯通菜单、路由与接口。

**Tech Stack:** Python 3.13 + FastAPI + SQLAlchemy 2.0(async) + Pydantic v2 + openai SDK；React 19 + TypeScript strict + Vite 7 + React Router 7 + Tailwind 4 + react-markdown。

**Spec:** `docs/prd/ASSISTANT_MVP_PRD.md`

## Global Constraints

- 本文档所有金额、数量、字段名以 Spec 为准：`assistant:chat`、46 → 47 个权限码、operator 10 → 11、消息上限 50 条 / 单条 8000 字符、裁剪 20 条 / 12000 字符、超时 60 秒、错误码 20001/20002/20003。
- 除认证/授权外，业务异常一律 HTTP 200 + `{code, message, data}`；未登录 401、无权限 403。
- 不新增数据表；不写 `conversations`；不记录用户消息与回答正文。
- 不改动任何既有接口的路径、请求/响应结构与权限码。
- 前端仅 PC 端；沿用 `@/` 别名与既有 shadcn 组件；TypeScript 严格模式（`noUnusedLocals`、`noUnusedParameters`）。
- 按项目规则：各任务**不单独执行 git commit**；全部完成后统一进行双审查体审核、使用用户指定的提交消息提交并 push 到 `github`。
- 命令使用 `.venv/Scripts/python.exe`（裸 `python` 在本机不可用）；前端 npm 使用 `npm.cmd`。

## Review Focus

以下五类输入/失败模式最容易在实现中被忽略，Spec 没有逐条给出断言，必须由对应任务的测试钉住：

1. 供应商 `api_key` 为空或 `endpoint` 非 OpenAI 兼容：必须得到 20003 / 20001，而不是 HTTP 500，且响应绝不含密钥。
2. 上游返回空 `choices` 或 `message.content = null`：应返回空字符串与 `finish_reason=null`，不抛异常。
3. 裁剪边界：恰好 20 条、总字符刚好 12000、单条即超长、裁剪后仍至少保留最后一条用户消息。
4. 权限边界：未登录 401；登录但无 `assistant:chat` 403；前端无权限用户不渲染菜单且直达 `/assistant` 跳 `/403`。
5. 模型选择边界：指定不存在的 `model_id`、库中无可用模型但有 `.env` 兜底、两者都没有时的 20002。

---

### Task 1: 后端助手的配置、契约与领域服务

**Files:**
- Create: `src/modules/assistant/__init__.py`
- Create: `src/modules/assistant/config.py`
- Create: `src/modules/assistant/schema.py`
- Create: `src/modules/assistant/service.py`
- Create: `test/assistant/__init__.py`
- Create: `test/assistant/conftest.py`
- Test: `test/assistant/test_assistant_service.py`

**Interfaces:**
- Consumes: `src.modules.model.model.LLMModel`（字段 `id`、`model_id`、`name`、`status`、`context_length`、`is_default`、`provider`）；`src.modules.model.repository.ModelRepository`；`src.core.exceptions.BizException`。
- Produces:
  - `AssistantSettings.OPENAI_API_KEY: str`、`OPENAI_BASE_URL: str`、`OPENAI_MODEL: str`；`get_assistant_settings() -> AssistantSettings`（`lru_cache` 单例）
  - `ChatMessage(role: Literal["user","assistant"], content: str)`、`ChatRequest(model_id: int | None, messages: list[ChatMessage])`
  - `ChatUsage(prompt_tokens: int, completion_tokens: int, total_tokens: int)`
  - `ChatResult(content: str, model_id: int | None, model: str, usage: ChatUsage | None, finish_reason: str | None, latency_ms: int, truncated: bool)`
  - `AssistantModelRead(id: int, model_id: str, name: str, context_length: int, is_default: bool)`
  - `AssistantService(db: AsyncSession, client_factory: ClientFactory | None = None)`，方法 `list_models() -> list[AssistantModelRead]`、`chat(data: ChatRequest) -> ChatResult`、`truncate(messages: list[ChatMessage]) -> tuple[list[dict[str, str]], bool]`（静态）
  - `ClientFactory = Callable[[str, str | None], Any]`，参数为 `(api_key, base_url)`

- [ ] **Step 1: 写失败测试 —— 裁剪规则**

在 `test/assistant/test_assistant_service.py` 写：

```python
def test_truncate_keeps_last_twenty_messages():
    messages = [ChatMessage(role="user", content=f"m{i}") for i in range(25)]
    kept, truncated = AssistantService.truncate(messages)
    assert len(kept) == 20
    assert kept[0]["content"] == "m5"
    assert truncated is True


def test_truncate_always_keeps_last_message_even_if_too_long():
    messages = [ChatMessage(role="user", content="x" * 20000)]
    kept, truncated = AssistantService.truncate(messages)
    assert len(kept) == 1
    assert truncated is True


def test_truncate_not_triggered_under_limits():
    messages = [ChatMessage(role="user", content="hi")]
    kept, truncated = AssistantService.truncate(messages)
    assert kept == [{"role": "user", "content": "hi"}]
    assert truncated is False
```

- [ ] **Step 2: 运行并确认失败**

Run: `.venv/Scripts/python.exe -m pytest test/assistant/test_assistant_service.py -q`
Expected: FAIL，`ModuleNotFoundError: No module named 'src.modules.assistant'`

- [ ] **Step 3: 创建配置与契约**

`config.py`：`class AssistantSettings(BaseSettings)` 三个字段均为 `str = ""`；`model_config = {"env_file": ".env", "env_file_encoding": "utf-8"}`；`get_assistant_settings()` 加 `@lru_cache`。

`schema.py`：

- `ChatMessage.role: Literal["user", "assistant"]`；`content: str = Field(min_length=1, max_length=8000)`。
- `ChatRequest.model_id: int | None = None`；`messages: list[ChatMessage] = Field(min_length=1, max_length=50)`；`@model_validator(mode="after")`：最后一条 `role` 不是 `user` 时抛 `ValueError("最后一条消息必须是用户消息")`。
- 其余四个模型按 Interfaces 定义。

- [ ] **Step 4: 实现 `truncate` 并运行**

`truncate` 规则：先取最后 20 条；再从头部逐条丢弃直到总字符 ≤ 12000，但保留至少最后一条；`truncated = len(kept) < len(messages)`；返回 `([{"role": m.role, "content": m.content} for m in kept], truncated)`。

Run: `.venv/Scripts/python.exe -m pytest test/assistant/test_assistant_service.py -q`
Expected: 3 passed

- [ ] **Step 5: 写失败测试 —— 模型解析与错误映射**

在 `test/assistant/conftest.py` 提供：

- 内存 SQLite 引擎与会话工厂（复用 `test/rbac/conftest.py` 的 `StaticPool` 写法）。
- 种子：供应商 A（`api_key="sk-test"`，`endpoint="https://example.test/v1"`）、供应商 B（`api_key=None`）；模型 `gpt-4o`（available、默认、供应商 A）、`gpt-4o-mini`（available、供应商 A）、`glm-4`（available、供应商 B）、`dead-model`（unavailable、供应商 A）。
- `FakeClient`：记录 `create(**kwargs)` 的入参；可配置返回响应或抛异常；实现 `async close()`。
- 夹具 `service`：`AssistantService(session, client_factory=fake_factory)`。

新增测试：

```python
async def test_list_models_returns_available_only(service):
    models = await service.list_models()
    assert {m.model_id for m in models} == {"gpt-4o", "gpt-4o-mini", "glm-4"}


async def test_chat_uses_default_model_when_model_id_omitted(service, fake_client):
    result = await service.chat(ChatRequest(messages=[ChatMessage(role="user", content="hi")]))
    assert fake_client.last_kwargs["model"] == "gpt-4o"
    assert result.model == "gpt-4o"


async def test_chat_rejects_unavailable_model(service):
    with pytest.raises(BizException) as exc:
        await service.chat(ChatRequest(model_id=4, messages=[...]))
    assert exc.value.code == 20002


async def test_chat_provider_without_key_returns_20003(service):
    with pytest.raises(BizException) as exc:
        await service.chat(ChatRequest(model_id=3, messages=[...]))
    assert exc.value.code == 20003


async def test_chat_upstream_error_maps_to_20001(service_with_error):
    with pytest.raises(BizException) as exc:
        await service_with_error.chat(ChatRequest(messages=[...]))
    assert exc.value.code == 20001
```

- [ ] **Step 6: 运行并确认失败**

Run: `.venv/Scripts/python.exe -m pytest test/assistant -q`
Expected: FAIL（`AssistantService` 无 `list_models`/`chat`）

- [ ] **Step 7: 实现 `AssistantService.list_models` 与模型解析**

- `list_models`：`select(LLMModel).where(LLMModel.status == "available").order_by(LLMModel.id)`，转 `AssistantModelRead`。
- `_resolve_target(model_id)` 返回内部 `_Target(db_id, model_name, api_key, base_url)`：
  1. 指定 `model_id` 且可用 → 该模型；不存在或不可用 → `BizException(20002, "模型不可用或不存在")`；
  2. 未指定 → `is_default` 的可用模型；否则第一个可用模型；
  3. 有库中模型时若 `provider.api_key` 为空 → `BizException(20003, "该模型所属供应商未配置密钥")`；
  4. 无库中模型 → `get_assistant_settings()` 的 `OPENAI_API_KEY` 与 `OPENAI_MODEL` 均非空则用兜底（`db_id=None`、`base_url=OPENAI_BASE_URL or None`），否则 `BizException(20002, "尚未配置可用模型，请联系管理员")`。

- [ ] **Step 8: 实现 `AssistantService.chat`**

- `messages, truncated = self.truncate(data.messages)`；
- `client = self._client_factory(api_key, base_url)`，默认工厂为 `AsyncOpenAI(api_key=..., base_url=..., timeout=60.0, max_retries=0)`；
- `started = time.perf_counter()`；`response = await client.chat.completions.create(model=model_name, messages=messages, stream=False)`；
- 任何异常 → `logger.warning("助手模型调用失败: {}", type(exc).__name__)` 并 `raise BizException(20001, "模型调用失败，请稍后重试") from exc`；
- `finally: await client.close()`；
- 映射：`content = response.choices[0].message.content or ""`（无 `choices` 时 `""`）、`usage`（上游为 `None` 时返回 `None`）、`finish_reason`、`latency_ms = int((perf_counter()-started)*1000)`。

- [ ] **Step 9: 运行并确认通过**

Run: `.venv/Scripts/python.exe -m pytest test/assistant -q`
Expected: 全部 passed

- [ ] **Step 10: 安装 openai 依赖（按 UTF-16 追加）**

```bash
.venv/Scripts/python.exe -m pip install openai
.venv/Scripts/python.exe -c "import openai;print(openai.__version__)"
```

把打印出的版本以 `openai==<version>` 追加到 `requirements.txt`，必须保持 UTF-16 编码：

```bash
.venv/Scripts/python.exe -c "p='requirements.txt'; s=open(p,encoding='utf-16').read().rstrip(); open(p,'w',encoding='utf-16',newline='').write(s+'\nopenai==<version>\n')"
```

校验：`.venv/Scripts/python.exe -c "print(open('requirements.txt',encoding='utf-16').read().splitlines()[-1])"` 输出 `openai==<version>`。

---

### Task 2: 后端 HTTP 接口、路由注册与权限种子

**Files:**
- Create: `src/modules/assistant/api.py`
- Modify: `src/main.py`（导入并注册 `assistant_router`）
- Modify: `init_data.py`（`PERM_DEFS` 增加 `assistant:chat`；`OPERATOR_READONLY_PERMS` 增加该码并注明"该集合现为 operator 默认权限"）
- Modify: `test/rbac/test_auth_me.py`（46 → 47、10 → 11，docstring 同步）
- Modify: `test/rbac/test_rbac_route_audit.py`（docstring 46 → 47）
- Test: `test/assistant/test_assistant_api.py`

**Interfaces:**
- Consumes: Task 1 的 `AssistantService`、`ChatRequest`、`ChatResult`、`AssistantModelRead`；`src.core.deps.require_permission`、`get_db`；`src.core.base_schema.ResponseSchema`。
- Produces: `router = APIRouter(prefix="/assistant", tags=["智能助手"])`；`get_assistant_service(db) -> AssistantService`；`GET /api/v1/assistant/models`、`POST /api/v1/assistant/chat`，两者均依赖 `require_permission("assistant:chat")`。

- [ ] **Step 1: 写失败测试 —— 权限与主流程**

在 `test/assistant/conftest.py` 增加：

- 用户：`admin`（`is_superuser=True`）、`chatty`（角色含 `assistant:chat`）、`plain`（无角色）；
- `api` 夹具：`app.dependency_overrides[get_db]` 注入测试会话；`get_assistant_service` 覆盖为"注入 `FakeClient` 的服务"；
- `ctx.headers(username)`。

`test_assistant_api.py`：

```python
async def test_chat_requires_login(api):
    resp = await api.post("/api/v1/assistant/chat", json={"messages": [{"role": "user", "content": "hi"}]})
    assert resp.status_code == 401

async def test_chat_requires_permission(api, ctx):
    resp = await api.post(..., headers=ctx.headers("plain"), json={...})
    assert resp.status_code == 403
    assert resp.json()["message"] == "无权限：assistant:chat"

async def test_chat_success(api, ctx, fake_client):
    resp = await api.post("/api/v1/assistant/chat", headers=ctx.headers("chatty"), json={
        "messages": [{"role": "user", "content": "你好"}]
    })
    body = resp.json()
    assert body["code"] == 200
    assert body["data"]["content"] == "你好，我是测试回答"
    assert body["data"]["model"] == "gpt-4o"
    assert body["data"]["truncated"] is False
    assert fake_client.last_kwargs["messages"] == [{"role": "user", "content": "你好"}]

async def test_models_endpoint_returns_available_models(api, ctx):
    resp = await api.get("/api/v1/assistant/models", headers=ctx.headers("chatty"))
    assert resp.status_code == 200
    assert {m["model_id"] for m in resp.json()["data"]} == {"gpt-4o", "gpt-4o-mini", "glm-4"}

async def test_api_key_never_returned(api, ctx):
    resp = await api.get("/api/v1/assistant/models", headers=ctx.headers("admin"))
    assert "sk-test" not in resp.text

async def test_chat_rejects_assistant_last_message(api, ctx):
    resp = await api.post("/api/v1/assistant/chat", headers=ctx.headers("chatty"), json={
        "messages": [{"role": "assistant", "content": "x"}]
    })
    assert resp.status_code == 422

async def test_chat_truncates_history(api, ctx, fake_client):
    messages = [{"role": "user", "content": f"m{i}"} for i in range(25)]
    resp = await api.post("/api/v1/assistant/chat", headers=ctx.headers("chatty"), json={"messages": messages})
    assert resp.json()["data"]["truncated"] is True
    assert len(fake_client.last_kwargs["messages"]) == 20
```

- [ ] **Step 2: 运行并确认失败**

Run: `.venv/Scripts/python.exe -m pytest test/assistant/test_assistant_api.py -q`
Expected: FAIL，`404`（路由不存在）

- [ ] **Step 3: 实现 `api.py` 并注册路由**

```python
router = APIRouter(prefix="/assistant", tags=["智能助手"])

def get_assistant_service(db: AsyncSession = Depends(get_db)) -> AssistantService:
    return AssistantService(db)

@router.get("/models", response_model=ResponseSchema[list[AssistantModelRead]], summary="获取可用模型")
async def list_models(service: AssistantService = Depends(get_assistant_service),
                      _user: User = Depends(require_permission("assistant:chat"))): ...

@router.post("/chat", response_model=ResponseSchema[ChatResult], summary="发送对话")
async def chat(data: ChatRequest, service: AssistantService = Depends(get_assistant_service),
               _user: User = Depends(require_permission("assistant:chat"))): ...
```

`main.py`：`from src.modules.assistant.api import router as assistant_router`，在 `agent_router` 之后 `app.include_router(assistant_router, prefix="/api/v1")`。

- [ ] **Step 4: 增加权限种子并同步测试数字**

`init_data.py` 的 `PERM_DEFS` 末尾追加：

```python
# assistant
("assistant:chat", "使用智能助手", "调用大模型进行对话"),
```

`OPERATOR_READONLY_PERMS` 加入 `"assistant:chat"`，并在集合上方注释：该集合现为 operator 默认权限（历史名称保留）。

`test/rbac/test_auth_me.py`：`assert len(PERM_DEFS) == 47`、`assert len(data["permissions"]) == 47`、`assert len(OPERATOR_READONLY_PERMS) == 11`，docstring 同步。
`test/rbac/test_rbac_route_audit.py`：docstring "46 个权限码" → "47 个权限码"。

- [ ] **Step 5: 运行接口测试与 RBAC 回归**

Run: `.venv/Scripts/python.exe -m pytest test/assistant test/rbac -q`
Expected: 全部 passed（RBAC 173 → 173，路由巡检因新增路由与权限码保持双向一致）

- [ ] **Step 6: 全量后端回归**

Run: `.venv/Scripts/python.exe -m pytest -q`
Expected: `2 failed, <N> passed`，两个失败仍为 `test_file_uploader.py::test_upload`（MinIO 未启动）与 `test_jwt.py::test_my_token`（硬编码令牌过期）。

---

### Task 3: 前端服务层与权限接入

**Files:**
- Create: `app/src/services/types/assistant.ts`
- Create: `app/src/services/mock/assistant.ts`
- Create: `app/src/services/api/assistant.ts`
- Create: `app/src/services/assistant.ts`
- Modify: `app/src/auth/routePermissions.ts`（新增 `/assistant` 规则）
- Modify: `app/src/auth/mockPermissions.ts`（`ALL_PERMISSION_CODES` 与 `OPERATOR_PERMISSION_CODES` 加入 `assistant:chat`）
- Test: `app/src/auth/__tests__/routePermissions.test.ts`、`app/src/auth/__tests__/permissions.test.ts`

**Interfaces:**
- Produces:
  - `AssistantModel { id: number; model_id: string; name: string; context_length: number; is_default: boolean }`
  - `ChatRole = 'user' | 'assistant'`；`ChatMessage { role: ChatRole; content: string }`
  - `ChatUsage { prompt_tokens: number; completion_tokens: number; total_tokens: number }`
  - `ChatResult { content: string; model_id: number | null; model: string; usage: ChatUsage | null; finish_reason: string | null; latency_ms: number; truncated: boolean }`
  - `assistantService.getModels(): Promise<AssistantModel[]>`、`assistantService.chat(payload: { model_id?: number; messages: ChatMessage[] }): Promise<ChatResult>`

- [ ] **Step 1: 写失败测试 —— 路由映射与权限目录**

`routePermissions.test.ts` 增加：

```ts
it('/assistant 需要 assistant:chat', () => {
  expect(getRequiredPermission('/assistant')).toBe('assistant:chat')
})
```

`permissions.test.ts` 改为 47 / 11，并把新增用例命名为 `assistant:chat 对 operator 可用`：

```ts
expect(ALL_PERMISSION_CODES).toHaveLength(47)
expect(new Set(ALL_PERMISSION_CODES).size).toBe(47)
expect(user.permissions).toHaveLength(11)
expect(user.permissions).toContain('assistant:chat')
```

- [ ] **Step 2: 运行并确认失败**

Run: `cd app && npm.cmd test -- --run src/auth/__tests__`
Expected: FAIL（47 ≠ 46，`/assistant` 返回 `null`）

- [ ] **Step 3: 实现权限与路由映射**

`mockPermissions.ts`：`ALL_PERMISSION_CODES` 末尾加 `'assistant:chat'`；`OPERATOR_PERMISSION_CODES` 加入同一码。
`routePermissions.ts`：在 Agent 规则之前加 `{ pattern: /^\/assistant\/?$/, code: 'assistant:chat' }`。

- [ ] **Step 4: 实现类型与服务层**

- `api/assistant.ts`：`apiClient.get<AssistantModel[]>('/assistant/models')`、`apiClient.post<ChatResult>('/assistant/chat', payload)`。
- `mock/assistant.ts`：模型列表含 `gpt-4o`（默认）与 `gpt-4o-mini`；`chat` 延迟 300ms 返回固定回答，`usage` 与 `truncated` 字段齐全。
- `services/assistant.ts`：`export const assistantService = USE_MOCK ? mockAssistantService : apiAssistantService`。

- [ ] **Step 5: 运行并确认通过**

Run: `cd app && npm.cmd test -- --run src/auth/__tests__`
Expected: 全部 passed

---

### Task 4: 前端聊天页面与导航

**Files:**
- Create: `app/src/pages/assistant/Chat.tsx`
- Create: `app/src/pages/assistant/index.ts`
- Create: `app/src/pages/assistant/__tests__/Chat.test.tsx`
- Modify: `app/src/App.tsx`（`<Route path="assistant" element={<AssistantChat />} />`）
- Modify: `app/src/layouts/DashboardLayout.tsx`（菜单项 `{ path: '/assistant', icon: Sparkles, label: '智能助手', perm: 'assistant:chat' }`，置于"工作台"之后）
- Modify: `app/package.json`（新增 `react-markdown`、`remark-gfm`）

**Interfaces:**
- Consumes: `assistantService`、`AssistantModel`、`ChatMessage`、`ChatResult`、`useAuth().hasPermission`。
- Produces: 默认导出 `Chat` 组件，页面级状态 `messages`、`models`、`selectedModelId`、`sending`、`error`、`truncatedNotice`。

- [ ] **Step 1: 安装 Markdown 依赖**

Run: `cd app && npm.cmd install react-markdown remark-gfm`
Expected: `package.json` 出现两个依赖，`npm.cmd run build` 后续可解析。

- [ ] **Step 2: 写失败测试 —— 页面主流程**

`Chat.test.tsx` 用 `vi.mock('@/services/assistant')` 提供假服务：

```tsx
it('加载模型并发送消息后展示回答', async () => { ... })
it('发送中禁用输入与发送按钮', async () => { ... })
it('服务失败时展示错误提示且保留用户消息', async () => { ... })
it('点击清空后回到空态', async () => { ... })
```

断言：模型下拉出现 `GPT-4o`；发送后出现用户气泡与助手回答；错误场景出现"模型调用失败，请稍后重试"；清空后消息区为空。

- [ ] **Step 3: 运行并确认失败**

Run: `cd app && npm.cmd test -- --run src/pages/assistant`
Expected: FAIL（模块不存在）

- [ ] **Step 4: 实现页面**

结构（单文件、组件内聚）：

- 顶部：标题"智能助手"、模型 `Select`、模型加载骨架、"清空对话"按钮；
- 消息区：空态引导（3 条示例问题，点击填入输入框）、用户/助手气泡、助手消息用 `ReactMarkdown remarkPlugins={[remarkGfm]}` 渲染、复制按钮；
- 输入区：`Textarea`，`Enter` 发送 / `Shift+Enter` 换行，空内容禁用；
- 发送：乐观追加用户消息 → 置 `sending` → `assistantService.chat({ model_id, messages: [...history, user] })` → 追加助手消息；`truncated` 为真时显示"较早的对话已省略"；
- 失败：`catch` 中在消息区展示错误文案，保留用户消息与输入内容，恢复可发送；
- 无可用模型：下拉禁用，显示"尚未配置可用模型，请联系管理员在模型管理中启用"；
- 滚动：新消息后 `scrollIntoView({ block: 'end' })`。

- [ ] **Step 5: 接入路由与导航**

`App.tsx` 在 `<RoutePermissionGuard>` 内、`profile` 之前加入 `assistant` 路由；`DashboardLayout` 菜单加在 `工作台` 之后，权限码 `assistant:chat`。

- [ ] **Step 6: 运行页面测试与前端全量**

Run: `cd app && npm.cmd test -- --run`
Expected: 既有 45 例 + 新增用例全部 passed

Run: `cd app && npm.cmd run build`
Expected: 构建成功（`tsc -b` 既有 185 个历史类型错误仍存在，若构建脚本包含 `tsc -b` 而失败，记录并改用 `npx vite build` 验证打包）

---

### Task 5: 文档、双审查与提交

**Files:**
- Create: `docs/test/backend/assistant-test-cases.md`
- Create: `docs/test/backend/assistant-test-report.md`
- Create: `docs/implements/assistant/README.md`（实现说明：模块边界、接口、错误码、模型解析顺序、已知限制）
- Modify: `docs/test/frontend/test-cases.md`、`docs/test/frontend/test-report.md`（权限码 46 → 47、operator 10 → 11 的既有表述）
- Modify: `docs/prd/ASSISTANT_MVP_PRD.md`（状态改为"已实现"，记录实际版本）

**Interfaces:**
- Consumes: Task 1–4 的全部产物与实测输出。
- Produces: 可复核的测试证据与实现说明；提交清单。

- [ ] **Step 1: 采集实测数据**

Run: `.venv/Scripts/python.exe -m pytest test/assistant -q`
Run: `.venv/Scripts/python.exe -m pytest -q`
Run: `cd app && npm.cmd test -- --run`
把文件数、用例数、通过/失败明细写入报告，数字必须与命令输出一致。

- [ ] **Step 2: 写测试用例与报告**

用例文档按 `test/assistant/` 的文件分节，逐条列出编号、场景、前置、步骤、期望；报告记录环境版本、执行命令、输出摘要、既有失败（MinIO、过期 JWT）与未覆盖项（真实上游、MySQL、并发）。

- [ ] **Step 3: 写实现说明**

覆盖：模块三件套职责、请求/响应字段、模型解析优先级、裁剪规则、错误码表、配置项、密钥处理、如何新增模型/供应商、排错指南、已知限制（无流式、无持久化、无限流）。

- [ ] **Step 4: 同步既有文档数字**

`docs/test/frontend/test-cases.md` 的"46 个"改为"47 个"、"10 个只读权限"改为"11 个默认权限"；`test-report.md` 同步；`docs/implements/rbac/02-permission-map.md` 增补 `assistant:chat` 行。

- [ ] **Step 5: 双审查体并行审核**

按 `CLAUDE.md` 启动 AI-Review-Agent 与 My-Review-Agent，各自输出问题清单与结论；任一方阻塞则修复后重审，直至双方通过。

- [ ] **Step 6: 提交与推送**

只暂存本次产物（`src/modules/assistant/`、`src/main.py`、`init_data.py`、`requirements.txt`、`test/assistant/`、`test/rbac/` 的相关修改、`app/` 下相关文件、`docs/` 相关文件）。提交消息由用户指定；未指定时先询问。推送远程 `github`，失败须如实报告。

---

## 自检记录

- **Spec 覆盖**：入口/模型选择/发送/多轮/清空/裁剪/渲染复制/状态错误（Task 4）、两个接口与鉴权（Task 2）、模型解析与配置（Task 1）、权限种子与前端权限（Task 2/3）、验收与文档（Task 5）。
- **类型一致**：`ChatResult.model_id` 为 `int | None`（`.env` 兜底时为空），前后端同名字段一致；`assistantService.chat` 的入参字段 `model_id`/`messages` 与后端 `ChatRequest` 对齐。
- **Review Focus 对应**：密钥与上游错误（Task 2 的 `test_api_key_never_returned`、Task 1 的 20001/20003 用例）、空 choices（Task 1 映射实现 + 用例）、裁剪边界（Task 1 三条裁剪测试 + Task 2 的 25 条用例）、权限边界（Task 2 的 401/403、Task 3/4 的菜单与路由）、模型选择边界（Task 1 的 20002/默认模型/兜底）。
- **规模**：计划共 5 个任务、11 个新增文件，无重复任务；未写实现正文。
