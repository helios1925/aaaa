"""智能助手的领域服务。

职责：解析目标模型、裁剪对话历史、调用 OpenAI SDK、把上游异常映射为业务异常。
本服务不持久化任何对话内容。
"""

from __future__ import annotations

import contextlib
import time
from collections.abc import Callable
from dataclasses import dataclass
from typing import Any

from loguru import logger
from sqlalchemy.ext.asyncio import AsyncSession

from src.core.exceptions import BizException
from src.modules.assistant.config import get_assistant_settings
from src.modules.assistant.schema import (
    AssistantModelRead,
    ChatMessage,
    ChatRequest,
    ChatResult,
    ChatUsage,
)
from src.modules.model.model import LLMModel
from src.modules.model.repository import ModelRepository

# 裁剪规则：最近 20 条、总字符不超过 12000
MAX_MESSAGES = 20
MAX_TOTAL_CHARS = 12000

# 上游调用超时与重试
REQUEST_TIMEOUT_SECONDS = 60.0
MAX_RETRIES = 0

# 业务错误码
ERR_UPSTREAM = 20001
ERR_NO_MODEL = 20002
ERR_MISSING_KEY = 20003

# 客户端工厂：参数为 (api_key, base_url)
ClientFactory = Callable[[str, str | None], Any]


@dataclass(frozen=True, slots=True)
class _Target:
    """本次请求实际调用的目标模型。"""

    db_id: int | None
    model_name: str
    api_key: str
    base_url: str | None


def _default_client_factory(api_key: str, base_url: str | None) -> Any:
    """构造 OpenAI 异步客户端。

    Args:
        api_key: 供应商或兜底配置的密钥。
        base_url: 供应商接口地址；``None`` 时使用 SDK 默认地址。

    Returns:
        ``openai.AsyncOpenAI`` 实例。
    """
    from openai import AsyncOpenAI

    return AsyncOpenAI(
        api_key=api_key,
        base_url=base_url,
        timeout=REQUEST_TIMEOUT_SECONDS,
        max_retries=MAX_RETRIES,
    )


class AssistantService:
    """智能助手服务。"""

    def __init__(
        self,
        db: AsyncSession,
        client_factory: ClientFactory | None = None,
    ) -> None:
        """初始化服务。

        Args:
            db: 异步数据库会话。
            client_factory: 客户端工厂；默认构造真实的 OpenAI 客户端，测试可注入假实现。
        """
        self._db = db
        self._model_repo = ModelRepository(db)
        self._client_factory: ClientFactory = client_factory or _default_client_factory

    @staticmethod
    def truncate(messages: list[ChatMessage]) -> tuple[list[dict[str, str]], bool]:
        """按条数与总字符裁剪对话历史。

        先保留最近 ``MAX_MESSAGES`` 条，再从最老的开始丢弃直到总字符不超过
        ``MAX_TOTAL_CHARS``，但始终至少保留最后一条消息。

        Args:
            messages: 原始对话历史（时间升序）。

        Returns:
            ``(裁剪后的消息字典列表, 是否发生裁剪)``。
        """
        kept = list(messages[-MAX_MESSAGES:])
        total_chars = sum(len(message.content) for message in kept)
        while len(kept) > 1 and total_chars > MAX_TOTAL_CHARS:
            dropped = kept.pop(0)
            total_chars -= len(dropped.content)

        # 裁剪后的首条若是 assistant 消息，逐条丢弃到首条为 user，
        # 兼容要求首条为 user/system 的上游实现；始终保留最后一条。
        while len(kept) > 1 and kept[0].role != "user":
            kept.pop(0)

        truncated = len(kept) < len(messages)
        payload = [{"role": message.role, "content": message.content} for message in kept]
        return payload, truncated

    async def list_models(self) -> list[AssistantModelRead]:
        """列出可供助手选择的模型。

        Returns:
            状态为 ``available`` 的模型列表，按主键升序。
        """
        models = await self._model_repo.get_available_models()
        return [
            AssistantModelRead(
                id=model.id,
                model_id=model.model_id,
                name=model.name,
                context_length=model.context_length,
                is_default=model.is_default,
            )
            for model in models
        ]

    async def chat(self, data: ChatRequest) -> ChatResult:
        """执行一次对话。

        Args:
            data: 对话请求。

        Returns:
            模型回答、用量与耗时等结果。

        Raises:
            BizException: 无可用模型（20002）、供应商缺密钥（20003）、上游失败（20001）。
        """
        target = await self._resolve_target(data.model_id)
        messages, truncated = self.truncate(data.messages)

        started = time.perf_counter()
        try:
            client = self._client_factory(target.api_key, target.base_url)
            try:
                response = await client.chat.completions.create(
                    model=target.model_name,
                    messages=messages,
                    stream=False,
                )
            finally:
                # 关闭失败不应掩盖调用结果或错误
                with contextlib.suppress(Exception):
                    await client.close()

            latency_ms = int((time.perf_counter() - started) * 1000)
            return self._to_result(response, target, latency_ms, truncated)
        except Exception as exc:
            logger.warning("助手模型调用失败: {}", type(exc).__name__)
            raise BizException(ERR_UPSTREAM, "模型调用失败，请稍后重试") from exc

    async def _resolve_target(self, model_id: int | None) -> _Target:
        """按请求与配置解析本次调用的目标模型。

        Args:
            model_id: 请求指定的平台模型主键；``None`` 表示未指定。

        Returns:
            解析出的调用目标。

        Raises:
            BizException: 模型不可用/不存在（20002）、供应商缺密钥（20003）。
        """
        models = await self._model_repo.get_available_models()

        selected: LLMModel | None = None
        if model_id is not None:
            selected = next((model for model in models if model.id == model_id), None)
            if selected is None:
                raise BizException(ERR_NO_MODEL, "模型不可用或不存在")
        elif models:
            selected = next(
                (model for model in models if model.is_default), models[0]
            )

        if selected is not None:
            api_key = selected.provider.api_key if selected.provider else None
            if not api_key:
                raise BizException(ERR_MISSING_KEY, "该模型所属供应商未配置密钥")
            return _Target(
                db_id=selected.id,
                model_name=selected.model_id,
                api_key=api_key,
                base_url=selected.provider.endpoint or None,
            )

        try:
            settings = get_assistant_settings()
        except Exception as exc:
            # 如 .env 不可读等配置层异常，统一按“无可用模型”处理，不落到 500
            logger.warning("助手配置加载失败: {}", type(exc).__name__)
            raise BizException(ERR_NO_MODEL, "尚未配置可用模型，请联系管理员") from exc

        if settings.OPENAI_API_KEY and settings.OPENAI_MODEL:
            return _Target(
                db_id=None,
                model_name=settings.OPENAI_MODEL,
                api_key=settings.OPENAI_API_KEY,
                base_url=settings.OPENAI_BASE_URL or None,
            )

        raise BizException(ERR_NO_MODEL, "尚未配置可用模型，请联系管理员")

    @staticmethod
    def _to_result(
        response: Any,
        target: _Target,
        latency_ms: int,
        truncated: bool,
    ) -> ChatResult:
        """把上游响应映射为接口结果。

        Args:
            response: OpenAI 响应对象。
            target: 本次调用的目标模型。
            latency_ms: 调用耗时（毫秒）。
            truncated: 是否裁剪了历史。

        Returns:
            统一的结果对象；上游缺字段时使用空字符串或 ``None``。
        """
        choices = getattr(response, "choices", None) or []
        content = ""
        finish_reason: str | None = None
        if choices:
            message = choices[0].message
            content = message.content or ""
            finish_reason = choices[0].finish_reason

        usage_obj = getattr(response, "usage", None)
        usage = None
        if usage_obj is not None:
            usage = ChatUsage(
                prompt_tokens=usage_obj.prompt_tokens,
                completion_tokens=usage_obj.completion_tokens,
                total_tokens=usage_obj.total_tokens,
            )

        return ChatResult(
            content=content,
            model_id=target.db_id,
            model=target.model_name,
            usage=usage,
            finish_reason=finish_reason,
            latency_ms=latency_ms,
            truncated=truncated,
        )
