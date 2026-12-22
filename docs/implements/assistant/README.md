# 智能助手（Chatbot MVP）实现说明

> 版本：v1.0（2026-12-22）
> 需求依据：`docs/prd/ASSISTANT_MVP_PRD.md`
> 实施计划：`docs/design/plans/assistant-mvp-plan.md`
> 读者：后端维护者、前端联调人员、需要给助手接入新模型的开发者

---

## 1. 模块边界

智能助手回答"用户与平台已配置的大模型对话"这一件事，不承担 Agent 编排、知识库检索或聊天记录存档。

| 概念 | 归属 | 本期关系 |
|---|---|---|
| 智能助手（Assistant） | `src/modules/assistant/` | 本期新增 |
| 模型与供应商 | `src/modules/model/`、`src/modules/provider/` | 复用，只读 |
| 对话日志（`/conversations`） | 前端页面 + 既有类型定义 | 不属于本期，聊天记录不写入 |
| RBAC 授权 | `src/modules/rbac/` | 新增权限码 `assistant:chat` |

---

## 2. 目录与分层

```text
src/modules/assistant/
├── __init__.py
├── config.py     模块级配置（.env 的 OPENAI_* 兜底）
├── schema.py     请求/响应模型
├── service.py    模型解析、历史裁剪、SDK 调用、错误映射
└── api.py        两个 HTTP 接口
```

本模块无自有数据表，采用与 `auth` / `captcha` 一致的三件套；没有 `model.py` 与 `repository.py`，模型查询复用 `ModelRepository`。

前端：

```text
app/src/pages/assistant/Chat.tsx        对话页
app/src/services/types/assistant.ts     类型
app/src/services/mock/assistant.ts      Mock 实现
app/src/services/api/assistant.ts       API 实现
app/src/services/assistant.ts           按 VITE_USE_MOCK 切换
```

---

## 3. 接口

| 方法 | 路径 | 权限 | 说明 |
|---|---|---|---|
| GET | `/api/v1/assistant/models` | `assistant:chat` | 可用模型列表，字段 `id/model_id/name/context_length/is_default` |
| POST | `/api/v1/assistant/chat` | `assistant:chat` | 非流式对话 |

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

- `model_id` 可省略；`messages` 1–50 条、单条 1–8000 字符，最后一条必须是 `user`。
- 响应 `data`：`content`、`model_id`、`model`、`usage`、`finish_reason`、`latency_ms`、`truncated`。

---

## 4. 模型解析顺序

1. 请求指定 `model_id` 且该模型 `status=available` → 使用该模型；不可用或不存在 → `20002`；
2. 未指定 → `is_default=true` 的可用模型；没有默认 → 第一个可用模型；
3. 有库中模型但 `provider.api_key` 为空 → `20003`；
4. 库中没有任何可用模型 → `.env` 的 `OPENAI_API_KEY` 与 `OPENAI_MODEL` 同时非空则兜底（`model_id=null`）；
5. 仍然没有 → `20002`。

`provider.endpoint` 作为 OpenAI SDK 的 `base_url`。供应商若不是 OpenAI 兼容协议（例如 Anthropic 原生端点），调用会失败并映射为 `20001`。

---

## 5. 历史裁剪

调用上游前执行：

- 最多保留最近 20 条消息；
- 总字符数不超过 12000，从最老的开始丢弃；
- 至少保留最后一条消息；
- 发生裁剪时响应 `truncated=true`，前端提示"较早的对话已省略"。

---

## 6. 错误码

| 场景 | HTTP | 业务码 | 前端提示 |
|---|---|---|---|
| 上游调用失败（鉴权失败 / 限流 / 超时 / 5xx） | 200 | 20001 | 模型调用失败，请稍后重试 |
| 无可用模型 | 200 | 20002 | 尚未配置可用模型，请联系管理员 |
| 供应商未配置密钥 | 200 | 20003 | 该模型所属供应商未配置密钥 |
| 未登录 / 令牌失效 | 401 | 401 | 跳转登录 |
| 无 `assistant:chat` | 403 | 403 | 无权限：assistant:chat |
| 入参不合法 | 422 | — | FastAPI 校验结构 |

上游原始错误只以异常类型名写入服务端日志，不记录密钥、消息正文与回答正文。

---

## 7. 配置

`src/modules/assistant/config.py`：

| 配置项 | 默认 | 说明 |
|---|---|---|
| `OPENAI_API_KEY` | 空 | 库中无可用模型时的兜底密钥 |
| `OPENAI_BASE_URL` | 空 | 兜底接口地址；空则用 SDK 默认 |
| `OPENAI_MODEL` | 空 | 兜底模型标识 |

配置放在模块内而非 `core/config.py`：助手是可选能力，避免与数据库/缓存配置耦合；后续若统一配置可再迁入核心 Settings。

---

## 8. 前端页面

- 路由 `/assistant`，权限码 `assistant:chat`；侧边栏"智能助手"位于工作台之后。
- 空态给出 3 条示例问题；发送时乐观追加用户消息并显示"正在生成…"。
- 回答用 `react-markdown` + `remark-gfm` 渲染，支持代码块；每条回答可复制。
- 无可用模型时禁用输入并提示管理员配置。
- 错误在消息区下方以 `role="alert"` 展示，保留用户消息（输入框在发送时已清空），并提供"重试"按钮复用当前历史，不重复追加用户消息；若上游返回空内容，提示"模型未返回内容，请重试"且不插入空回答，避免污染下一轮请求。
- 发送期间输入框、发送与"清空对话"按钮均禁用；`Enter` 发送会排除输入法组合态（`isComposing`），中文候选词确认不会误发。
- 发送前只截取最近 50 条消息作为请求体（`messageWindow.ts`），并丢弃窗口首条的 assistant 消息；本地仍保留完整渲染历史，避免长对话触发 422。

---

## 9. 常用操作

### 给助手新增一个可用模型

在"模型管理"中新增模型并确保 `status=available`、所属供应商配置了 `api_key`；无需改代码。若希望它成为默认模型，勾选"设为默认"。

### 使用 `.env` 兜底而不建模型记录

在 `.env` 中配置：

```dotenv
OPENAI_API_KEY=sk-xxx
OPENAI_BASE_URL=https://api.openai.com/v1
OPENAI_MODEL=gpt-4o-mini
```

注意：只要库中存在任一可用模型，兜底配置不会生效。

### 升级已有数据库

已有库不会自动补权限码，需执行一次幂等同步：

```bash
.venv/Scripts/python.exe scripts/sync_rbac_permissions.py
```

脚本只增不删：补齐 `assistant:chat`，并给内置 `operator` 角色补上该授权；重复执行结果一致。

### 排错

| 现象 | 排查 |
|---|---|
| 页面提示"尚未配置可用模型" | 检查模型 `status` 是否为 `available`；或检查 `.env` 三项是否齐全 |
| 返回 20003 | 到"模型供应商"检查该供应商 `api_key` |
| 返回 20001 | 看服务端日志中的异常类型；确认 `endpoint` 是 OpenAI 兼容地址、模型名拼写正确 |
| 403 | 用户角色是否含 `assistant:chat` 或 `assistant:*` |
| 长对话后被截断 | 正常行为；裁剪规则见第 5 节 |

---

## 10. 测试

```bash
.venv/Scripts/python.exe -m pytest test/assistant -q
cd app && npm.cmd test -- --run src/pages/assistant
```

用例清单见 `docs/test/backend/assistant-test-cases.md`，结果见 `docs/test/backend/assistant-test-report.md`。

---

## 11. 已知限制

- 非流式：回答需一次性生成完毕；流式列为下一增量。
- 不持久化：刷新即丢失，不写入对话日志。
- 无限流与配额：`assistant:chat` 控制人群，但未限制调用频率。
- 页面细节待打磨：模型列表加载只显示文本而非骨架屏；"较早的对话已省略"提示会常驻到下一次回答或清空；网络层错误（如 `Failed to fetch`）直接展示英文，未做统一中文映射。
- 模型下拉只按 `status=available` 过滤，不校验供应商是否配置密钥：选中无密钥供应商的模型会得到 `20003`，后续可在列表层过滤或标注。
- 未内置 System Prompt：请求原样透传用户历史。
- 不处理多模态、Tool Calling、RAG、MCP。
