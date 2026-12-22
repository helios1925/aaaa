# 智能助手（Chatbot MVP）· 后端测试用例

> 模块：智能助手（`src/modules/assistant/`）
> 测试框架：pytest 9.0.2 + pytest-asyncio（`asyncio_mode = auto`）
> 测试代码：`test/assistant/`（2 个测试文件，1 个夹具文件）
> 用例总数：31
> 上游依赖：通过 `client_factory` 注入假 OpenAI 客户端，不访问真实网络

---

## 1. 领域服务（`test/assistant/test_assistant_service.py`，17 例）

| 编号 | 用例 | 前置 | 步骤 | 预期结果 |
|---|---|---|---|---|
| S-01 | 按条数裁剪 | 25 条用户消息 | `AssistantService.truncate(messages)` | 保留最近 20 条，首条为 `m5`，`truncated=True` |
| S-02 | 超字符仍保留最后一条 | 2 条各 7000 字符 | 同上 | 仅保留最后一条，`truncated=True` |
| S-03 | 未超限不裁剪 | 1 条消息 | 同上 | 原样返回，`truncated=False` |
| S-04 | 模型列表只含可用模型 | 种子含 3 个可用、1 个不可用 | `service.list_models()` | 返回 `gpt-4o`、`gpt-4o-mini`、`glm-4` |
| S-05 | 未指定模型用默认模型 | 默认模型为 `gpt-4o` | `service.chat(...)` | 上游收到 `model=gpt-4o`，`model_id=1` |
| S-06 | 指定模型生效 | 传入 `model_id=2` | `service.chat(...)` | 上游收到 `model=gpt-4o-mini` |
| S-07 | 指定不可用模型 | `model_id=4`（unavailable） | `service.chat(...)` | 抛 `BizException(code=20002)` |
| S-08 | 指定不存在模型 | `model_id=999` | `service.chat(...)` | 抛 `BizException(code=20002)` |
| S-09 | 供应商缺密钥 | `model_id=3` 所属供应商无 key | `service.chat(...)` | 抛 `BizException(code=20003)` |
| S-10 | 上游异常映射 | 假客户端抛 `RuntimeError` | `service.chat(...)` | 抛 `BizException(code=20001)`，不抛原始异常 |
| S-11 | 上游空 choices | 假客户端返回 `choices=[]` | `service.chat(...)` | `content=""`、`finish_reason=None`、`usage=None` |
| S-12 | `.env` 兜底 | 删除全部模型；配置 `OPENAI_API_KEY/OPENAI_BASE_URL/OPENAI_MODEL` | `service.chat(...)` | 上游收到 `model=env-model`，`model_id=null` |
| S-13 | 无模型且无兜底 | 删除全部模型；配置为空 | `service.chat(...)` | 抛 `BizException(code=20002)` |
| S-14 | 配置加载容错 | 临时 `.env` 含 `APP_NAME`/`DB_HOST`/`REDIS_HOST` 等无关键 | `AssistantSettings(_env_file=env)` | 正常加载，只取 `OPENAI_*`，不因无关键报错 |
| S-15 | 恰好 20 条边界 | 20 条消息 | `truncate(...)` | 保留 20 条，`truncated=False` |
| S-16 | 裁剪后首条为 assistant | 以 assistant 开头的历史 | `truncate(...)` | 丢弃首条 assistant 到首条为 user，`truncated=True` |
| S-17 | 上游 content 为 None | 假响应 `message.content=None` | `service.chat(...)` | `content=""`，`finish_reason=length`，不抛异常 |

## 2. HTTP 接口（`test/assistant/test_assistant_api.py`，14 例）

接口：`GET /api/v1/assistant/models`、`POST /api/v1/assistant/chat`，均需 `assistant:chat`。

| 编号 | 用例 | 用户 | 步骤 | 预期结果 |
|---|---|---|---|---|
| A-01 | 未登录 | 无令牌 | `POST /assistant/chat` | HTTP 401 |
| A-02 | 无权限 | `plain`（无角色） | 同上 | HTTP 403，`message=无权限：assistant:chat` |
| A-03 | 对话成功 | `chatty` | 发送一条用户消息 | HTTP 200，`data.content`、`model`、`model_id`、`usage`、`truncated=false` 正确；上游收到 `stream=false` 与原样消息 |
| A-04 | 模型列表 | `chatty` | `GET /assistant/models` | 只返回 3 个可用模型，字段为 `id/model_id/name/context_length/is_default` |
| A-05 | 密钥不外泄 | `admin` | 调用两个接口 | 响应文本不含 `sk-test` |
| A-06 | 最后一条非用户消息 | `chatty` | `messages` 末条为 assistant | HTTP 422 |
| A-07 | 超过 50 条消息 | `chatty` | 发送 51 条 | HTTP 422 |
| A-08 | 历史裁剪 | `chatty` | 发送 25 条 | `data.truncated=true`，上游只收到 20 条 |
| A-09 | 不可用模型 | `chatty` | `model_id=4` | HTTP 200，`code=20002` |
| A-10 | 供应商缺密钥 | `chatty` | `model_id=3` | HTTP 200，`code=20003` |
| A-11 | 上游异常 | `chatty` | 假客户端抛错 | HTTP 200，`code=20001`，`message=模型调用失败，请稍后重试` |
| A-12 | 无模型返回 20002 | `chatty` | 库中无模型、`.env` 未配置（真实加载配置，不 monkeypatch） | HTTP 200，`code=20002`，不是 500 |
| A-13 | 模型列表未登录 | 无令牌 | `GET /assistant/models` | HTTP 401 |
| A-14 | 模型列表无权限 | `plain` | 同上 | HTTP 403 |

## 3. 覆盖矩阵

| 规则 | 覆盖用例 |
|---|---|
| 裁剪 20 条 / 12000 字符 | S-01～S-03、S-15、S-16、A-08 |
| 模型解析（默认 / 指定 / 不可用 / 不存在） | S-04～S-08、A-09 |
| `.env` 兜底与无模型 | S-12～S-14、A-12 |
| 供应商密钥缺失 | S-09、A-10 |
| 上游异常映射为业务码 | S-10、S-11、A-11 |
| 鉴权 401 / 403 | A-01、A-02、A-13、A-14 |
| 裁剪后首条为 user | S-16 |
| 入参校验 | A-06、A-07 |
| 密钥不外泄 | A-05 |

## 4. 未覆盖与已知缺口

- 未访问真实 OpenAI / 兼容端点，上游兼容性（不同供应商 `base_url`、模型名）需联调验证。
- 未覆盖真实 MySQL；测试运行在内存 SQLite。
- `.env` 兜底分支已由 S-12/S-13 覆盖，但未验证真实 GitHub/兼容端点的连通性。
- 未覆盖并发请求、限流与上游超时的真实耗时行为（超时参数为 60 秒，测试中不等待）。
- 前端页面用例见 `app/src/pages/assistant/__tests__/Chat.test.tsx`（10 例）与 `messageWindow.test.ts`（3 例），不计入本文件。
