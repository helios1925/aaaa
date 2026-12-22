"""智能助手的请求与响应契约。"""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field, model_validator

ChatRole = Literal["user", "assistant"]


class ChatMessage(BaseModel):
    """一条对话消息。

    Attributes:
        role: 消息角色，仅支持 ``user`` / ``assistant``。
        content: 消息正文，1–8000 字符。
    """

    role: ChatRole
    content: str = Field(min_length=1, max_length=8000)


class ChatRequest(BaseModel):
    """发送对话请求。

    Attributes:
        model_id: 平台模型主键；省略时使用默认或第一个可用模型。
        messages: 完整对话历史，1–50 条，最后一条必须是用户消息。
    """

    model_id: int | None = None
    messages: list[ChatMessage] = Field(min_length=1, max_length=50)

    @model_validator(mode="after")
    def _last_message_must_be_user(self) -> ChatRequest:
        """校验最后一条消息来自用户。

        Raises:
            ValueError: 最后一条消息不是用户消息。
        """
        if self.messages[-1].role != "user":
            raise ValueError("最后一条消息必须是用户消息")
        return self


class ChatUsage(BaseModel):
    """上游返回的 token 用量。"""

    prompt_tokens: int
    completion_tokens: int
    total_tokens: int


class ChatResult(BaseModel):
    """一次对话的判定结果。

    Attributes:
        content: 模型回答；上游未返回时为空字符串。
        model_id: 平台模型主键；使用 ``.env`` 兜底时为 ``None``。
        model: 实际调用的模型标识。
        usage: token 用量；上游未返回时为 ``None``。
        finish_reason: 结束原因；上游未返回时为 ``None``。
        latency_ms: 后端调用上游的耗时（毫秒）。
        truncated: 是否因超长裁剪了历史。
    """

    content: str
    model_id: int | None
    model: str
    usage: ChatUsage | None = None
    finish_reason: str | None = None
    latency_ms: int
    truncated: bool


class AssistantModelRead(BaseModel):
    """可供助手选择的模型。"""

    id: int
    model_id: str
    name: str
    context_length: int
    is_default: bool
