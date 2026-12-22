# 智能助手（Chatbot）MVP · 增量 PRD

| 项目 | 内容 |
|---|---|
| 文档版本 | v1.1 |
| 文档状态 | 已实现（2026-12-22） |
| 编写日期 | 2026-12-22 |
| 文档类型 | 增量产品需求文档（PRD） |
| 上游基线 | `docs/prd/PROJECT_SPEC_V3.md`（第 7 节"智能助手"占位、第 5 节 RBAC） |
| 本期范围 | 一个基于 OpenAI SDK 的简单大模型对话 MVP；不做记忆、RAG、Tool、MCP |
| 与 V3 的关系 | 将 V3 第 7 节的占位转为第一个可交付增量；V3 正文不改，后续可合并为 V4 |

---

## 1. 背景与定位

V3 把"智能助手"列为 Roadmap 占位，预留 `assistant:*` 权限命名空间，但明确"本期不设计、不开发、不建表、不放入口"。本期开启该增量的第一个 MVP：

- **是什么**：平台内面向所有登录用户的通用对话页，用户选择平台已配置的模型，发送消息并得到回答。
- **不是什么**：不是 Agent 调试台，不是对外客服机器人，不是知识库问答，不是多轮记忆产品。
- **为什么先做**：平台已有模型与供应商管理、RBAC 授权，缺一个"配好的模型能立刻用起来"的最小闭环；这也是后续接入 Prompt / 知识库 / 工具 / Agent 的落点。

### 1.1 术语

| 术语 | 含义 | 不是什么 |
|---|---|---|
| 智能助手（Assistant） | 本期新增的对话式入口，用户与平台配置的大模型直接对话 | 不是 V3 第 2 节的产品整体 |
| 聊天会话（Chat Session） | 一次页面内连续的问答，仅存在于前端内存 | 不是"对话日志" |
| 对话日志（Conversation Log） | 既有 `/conversations` 页面与 `Conversation` 类型，记录 Agent 运行的存档与 trace | 本期不产生、不写入、不打通 |
| 模型（Model） | `models` 表中的一条记录，含 `model_id`（如 `gpt-4o`）与所属供应商 | 不是供应商 |
| 供应商（Provider） | `model_providers` 表中的一条记录，含 `endpoint` 与 `api_key` | 密钥不返回前端 |

---

## 2. 目标、非目标与反目标

### 2.1 目标

- G1：登录用户在平台内可完成"选模型 → 发消息 → 看到回答"的完整闭环。
- G2：模型与供应商复用平台既有配置，密钥只在后端使用，不出现在浏览器。
- G3：模型调用失败时有明确、可区分的中文提示，不出现白屏或原始异常。
- G4：新入口纳入 RBAC，无权限用户看不到菜单、进不了页面、调不了接口。
- G5：不破坏既有功能：不改动任何已有接口的路径、请求/响应结构与权限码。

### 2.2 非目标

- 不做流式输出（SSE / WebSocket）。
- 不做聊天记录持久化、历史会话列表、跨刷新恢复。
- 不做 System Prompt 编辑、temperature / max_tokens 参数面板。
- 不做 RAG、知识库检索、Tool Calling、MCP、Agent 编排、多模态。
- 不做重新生成、停止生成、导出、分享、反馈评分。
- 不做移动端适配。

### 2.3 反目标（出现即视为失败）

- 浏览器能拿到 `provider.api_key`。
- 后端把用户消息或模型回答写入数据库或日志文件（除必要的运行日志元数据）。
- 无 `assistant:chat` 权限的用户仍能调用对话接口。
- 模型调用失败时返回 HTTP 500 或把上游原始错误透传给用户。
- 为做本功能改动既有 `models` / `model_providers` / `conversations` 接口的契约。

---

## 3. 用户与权限

| 角色 | 默认权限 | 行为 |
|---|---|---|
| 超级管理员（`is_superuser`） | 全部 | 可使用助手；菜单与页面始终可见 |
| `admin` 角色 | 含 `assistant:chat` | 可使用助手 |
| `operator` 角色 | 含 `assistant:chat` | 可使用助手（本期开放给运营，便于试用模型） |
| 自定义角色 | 由管理员决定 | 授予 `assistant:chat` 后可用 |

- 新增权限码：`assistant:chat`（"使用智能助手"），权限码总数 46 → 47。
- 权限校验沿用既有 `require_permission("assistant:chat")`，超管豁免、`assistant:*` 通配同样生效。
- 菜单、路由、按钮三处一致：无权限不渲染入口、直接访问 `/assistant` 跳 `/403`、接口返回 403。

---

## 4. 功能需求

### FR-ASSISTANT-01 对话入口

- 侧边栏新增顶级菜单"智能助手"，位于"工作台"之后，路由 `/assistant`。
- 仅需登录 + `assistant:chat`；两个条件任一不满足：未登录跳 `/login`，无权限跳 `/403`。
- 页面为单页对话界面，不含会话列表。

### FR-ASSISTANT-02 模型选择

- 页面顶部提供模型下拉，默认选中 `is_default=true` 的模型；若无默认，选第一个 `status=available` 的模型。
- 下拉数据来自 `GET /api/v1/assistant/models`，只返回 `id`、`model_id`、`name`、`context_length`、`is_default`，不返回供应商、密钥、价格。
- 无可用模型时：下拉禁用，页面提示"尚未配置可用模型，请联系管理员在模型管理中启用"。
- 切换模型不影响已发送的消息；下一条消息使用新模型。

### FR-ASSISTANT-03 发送消息

- 输入框支持多行，`Enter` 发送、`Shift+Enter` 换行；空内容或纯空白不发送。
- 发送后：
  1. 用户消息立即上屏；
  2. 助手气泡显示"正在生成"骨架；
  3. 收到响应后替换为回答内容；
  4. 失败时在消息区展示错误提示与"重试"按钮，保留用户消息；重试复用当前历史，不重复追加用户消息。
- 生成期间输入框与发送按钮禁用，避免并发请求。
- 对话区自动滚动到底部。

### FR-ASSISTANT-04 多轮上下文

- 前端每次发送时附带本次页面内的完整对话历史（`role` 仅 `user` / `assistant`）。
- 后端无状态，不保存、不缓存任何消息。
- 上下文裁剪由后端执行（见 FR-ASSISTANT-06）。
- 页面刷新或离开页面后，对话内容丢失，这是本期的明确预期。

### FR-ASSISTANT-05 清空对话

- 提供"清空对话"按钮；点击后清空前端消息列表，回到空状态。
- 清空不影响模型选择。

### FR-ASSISTANT-06 上下文长度保护

- 后端在调用模型前裁剪历史：
  - 最多保留最近 20 条消息；
  - 总字符数不超过 12000；
  - 从最老的消息开始丢弃，至少保留最后一条用户消息。
- 发生裁剪时，响应 `data.truncated = true`；前端在消息区顶部显示一次性提示"较早的对话已省略"。

### FR-ASSISTANT-07 回答渲染与复制

- 回答按 Markdown 渲染，支持代码块与行内代码。
- 每条助手消息提供"复制"按钮，复制原始 Markdown 文本。
- 不渲染 HTML 片段，避免 XSS。

### FR-ASSISTANT-08 状态与错误

- 空态：首次进入且无消息时，显示引导文案与 3 条示例问题（点击填入输入框，不自动发送）。
- 加载态：模型列表加载中显示骨架；发送中显示"正在生成"。
- 错误态：区分以下情况并给出中文提示（错误码见第 7 节）：
  - 无可用模型；
  - 供应商未配置密钥；
  - 模型调用失败（上游报错、超时、限流）；
  - 网络异常 / 登录失效（沿用既有 401 处理）。

---

## 5. 接口设计

统一前缀 `/api/v1`，响应体沿用 `{"code", "message", "data"}`。

### 5.1 获取可用模型

```http
GET /api/v1/assistant/models
权限：assistant:chat
```

```json
{
  "code": 200,
  "message": "success",
  "data": [
    {"id": 1, "model_id": "gpt-4o", "name": "GPT-4o", "context_length": 128000, "is_default": true}
  ]
}
```

- 仅返回 `status=available` 的模型。
- 返回空数组表示无可用模型（不是错误）。

### 5.2 发送对话

```http
POST /api/v1/assistant/chat
权限：assistant:chat
```

请求：

```json
{
  "model_id": 1,
  "messages": [
    {"role": "user", "content": "你好"},
    {"role": "assistant", "content": "你好，有什么可以帮你？"},
    {"role": "user", "content": "介绍一下你自己"}
  ]
}
```

| 字段 | 必填 | 约束 |
|---|---|---|
| `model_id` | 否 | `models.id`；省略时取默认模型，再退到第一个可用模型 |
| `messages` | 是 | 1–50 条；`role` 仅 `user` / `assistant`；单条 1–8000 字符；最后一条必须是 `user` |

成功响应：

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "content": "我是一个……",
    "model_id": 1,
    "model": "gpt-4o",
    "usage": {"prompt_tokens": 12, "completion_tokens": 34, "total_tokens": 46},
    "finish_reason": "stop",
    "latency_ms": 1234,
    "truncated": false
  }
}
```

- `usage` 在上游未返回时为 `null`；`finish_reason` 同理。
- `latency_ms` 为后端调用上游的耗时（毫秒）。

### 5.3 鉴权

- 两个接口均需登录且需 `assistant:chat`：
  - 未登录 / token 失效 → HTTP 401；
  - 已登录但无权限 → HTTP 403，`message` 为 `无权限：assistant:chat`。
- 接口不写入 `conversations` 或任何新表。

---

## 6. 技术方案

### 6.1 后端模块

- 新建 `src/modules/assistant/`，因无自有数据表，采用与 `auth` / `captcha` 一致的三件套：
  - `api.py`：路由与依赖；
  - `schema.py`：请求/响应模型；
  - `service.py`：模型解析、上下文裁剪、OpenAI SDK 调用、错误映射。
- 模型与供应商读取复用既有 `ModelRepository` / `ProviderRepository`，不新建表、不写 SQL 到 api 层。
- 使用 `openai.AsyncOpenAI`，按供应商配置构造客户端：
  - `api_key` = `provider.api_key`；
  - `base_url` = `provider.endpoint`；
  - 超时 60 秒，最多重试 0 次（重试交给前端由用户触发）。
- 请求参数固定：`model=model.model_id`、`messages=裁剪后的消息`、`stream=False`；不发送 system 消息。

### 6.2 模型来源优先级

1. 请求指定 `model_id` 且该模型 `status=available` → 使用该模型；
2. 请求未指定 → `is_default=true` 且 `available` 的模型；
3. 仍无 → 第一个 `available` 的模型；
4. 仍无 → 检查 `.env` 兜底配置（`OPENAI_API_KEY` / `OPENAI_BASE_URL` / `OPENAI_MODEL`），齐全则使用；
5. 都没有 → 业务码 `20002`（无可用模型）。

### 6.3 配置

新增模块级配置 `src/modules/assistant/config.py`（`AssistantSettings`，基于 pydantic-settings，读取同一 `.env`），三项均可选、默认空：

| 配置项 | 说明 |
|---|---|
| `OPENAI_API_KEY` | 兜底调用密钥 |
| `OPENAI_BASE_URL` | 兜底接口地址，空则用 SDK 默认 |
| `OPENAI_MODEL` | 兜底模型标识 |

`.env.example` 同步补充说明。未配置时功能仍可运行（只依赖库中模型）。

> 说明：不并入 `core/config.py`，因为助手是可选能力，且该文件当前还有未提交的本地 SQLite 配置改动；模块级配置能保持本次提交只含助手相关变更。若团队后续统一配置，可再迁入核心 Settings。

### 6.4 前端

- 新增 `/assistant` 页面：`app/src/pages/assistant/Chat.tsx`。
- 服务层沿用 Mock/API 双实现：
  - `app/src/services/types/assistant.ts`；
  - `app/src/services/mock/assistant.ts`（本地假回答，便于 `VITE_USE_MOCK=true` 演示）；
  - `app/src/services/api/assistant.ts`；
  - `app/src/services/assistant.ts` 切换导出。
- 路由权限映射新增 `/assistant → assistant:chat`；侧边栏菜单加入同一权限码。
- Mock 权限目录 46 → 47，`admin` 与 `operator` 均含 `assistant:chat`。

---

## 7. 错误码

| 场景 | HTTP | 业务码 | 提示 |
|---|---|---|---|
| 指定模型不可用或不存在 | 200 | 20002 | 模型不可用或不存在 |
| 库中无可用模型（含 `.env` 未配置） | 200 | 20002 | 尚未配置可用模型，请联系管理员 |
| 供应商未配置密钥 | 200 | 20003 | 该模型所属供应商未配置密钥 |
| 上游调用失败（鉴权失败 / 限流 / 超时 / 5xx） | 200 | 20001 | 模型调用失败，请稍后重试 |
| 未登录 / token 失效 | 401 | 401 | 未登录或 token 已失效 |
| 无权限 | 403 | 403 | 无权限：assistant:chat |
| 入参不合法 | 422 | — | FastAPI 校验结构 |

- 沿用 ADR-07：除认证/授权外，业务异常保持 HTTP 200 + 业务码。
- 上游原始错误只写服务端日志（不含密钥与完整消息内容），不透传给前端。

---

## 8. 非功能需求

- **安全**：密钥只在后端；日志不打印密钥、完整用户消息与完整回答；不做请求内容持久化。
- **性能**：单次请求等待上游返回，前端显示生成态；接口不设缓存。
- **成本**：`assistant:chat` 控制可用人群；本期不做配额与限流，列入后续项。
- **兼容性**：不改动既有接口与数据表；`assistant:chat` 为纯增量。
- **可维护性**：沿用项目分层与统一响应；OpenAI SDK 调用集中在 service 的单一方法，便于替换供应商。

---

## 9. 验收标准

- [ ] 全新库初始化后，`permissions` 含 47 项权限码，`admin` 47 项、`operator` 11 项。
- [ ] `admin` 登录后侧边栏可见"智能助手"，可完成一次问答并看到 Markdown 渲染的回复。
- [ ] `operator` 默认可用智能助手；无 `assistant:chat` 的自定义角色用户看不到菜单，直接访问 `/assistant` 跳 `/403`，调用接口返回 403。
- [ ] 模型下拉只显示可用模型；选中非默认模型后，下一次回答使用该模型。
- [ ] 未配置任何可用模型时，页面显示引导提示，不出现白屏或 500。
- [ ] 供应商密钥缺失时，页面提示"该模型所属供应商未配置密钥"。
- [ ] 上游返回 401/429/5xx/超时，页面统一提示"模型调用失败，请稍后重试"，登录态不丢失。
- [ ] 刷新页面后对话清空，模型选择保留在默认值。
- [ ] 连续发送 20 轮后，后端发生裁剪并返回 `truncated=true`，前端显示"较早的对话已省略"。
- [ ] 浏览器网络面板中任何响应都不含 `api_key`。
- [ ] 既有功能回归通过：RBAC 173 例、智能助手后端 31 例、前端 61 例，既有业务接口行为不变。

---

## 10. 影响范围与实施顺序

| 层 | 改动 |
|---|---|
| 后端 | `src/modules/assistant/{api,schema,service,config}.py`；`src/main.py` 注册路由；`init_data.py` 增加 `assistant:chat` 与 operator 授权；`requirements.txt` 增加 `openai` |
| 前端 | `pages/assistant/Chat.tsx`；`services/{types,mock,api}/assistant.*`；`App.tsx` 路由；`layouts/DashboardLayout.tsx` 菜单；`auth/routePermissions.ts`、`auth/mockPermissions.ts`；`package.json` 增加 Markdown 渲染依赖 |
| 测试 | 后端 `test/assistant/`（mock OpenAI SDK）；前端 `app/src/pages/assistant/__tests__/` |
| 文档 | 本 PRD；实施计划；开发完成后补 `docs/test` 与 `docs/implements/assistant` |

建议顺序：权限种子与 RBAC 接入 → 后端模型列表与对话接口 → 前端页面与 Mock → 联调 → 测试与文档。

---

## 11. 待确认 / 开放问题

| # | 问题 | 本版默认 |
|---|---|---|
| 1 | `operator` 是否默认可用助手（会产生模型调用成本） | 默认授予；如不希望，改为仅 admin |
| 2 | 模型下拉是否允许选择 `status` 非 available 的模型 | 不允许，只显示可用模型 |
| 3 | 是否需要"停止生成"（非流式下只能中断请求） | 不做 |
| 4 | 是否把聊天记录写入对话日志供审计 | 本期不写；后续可单独立项 |
| 5 | 是否需要限流 / 配额 | 本期不做，列入后续 |
| 6 | System Prompt 是否内置平台人格 | 不内置，纯透传 |
| 7 | 文档落位：本 PRD 是否最终合并为 V4 | 先独立增量，V4 合并待后续 |
