"""AssistantService 的裁剪规则与模型解析单元测试。"""

from __future__ import annotations

from pathlib import Path
from types import SimpleNamespace

import pytest
from sqlalchemy import delete
from sqlalchemy.ext.asyncio import AsyncSession

from src.core.exceptions import BizException
from src.modules.assistant.config import AssistantSettings
from src.modules.assistant.schema import ChatMessage, ChatRequest
from src.modules.assistant.service import AssistantService
from src.modules.model.model import LLMModel
from test.assistant.conftest import FakeClient


def test_truncate_keeps_last_twenty_messages() -> None:
    """超过 20 条时只保留最近 20 条，并标记已裁剪。"""
    messages = [
        ChatMessage(role="user", content=f"m{index}") for index in range(25)
    ]

    kept, truncated = AssistantService.truncate(messages)

    assert len(kept) == 20
    assert kept[0]["content"] == "m5"
    assert truncated is True


def test_truncate_always_keeps_last_message_even_if_too_long() -> None:
    """总字符超限时仍保留最后一条，不返回空历史。"""
    messages = [
        ChatMessage(role="user", content="a" * 7000),
        ChatMessage(role="user", content="b" * 7000),
    ]

    kept, truncated = AssistantService.truncate(messages)

    assert len(kept) == 1
    assert kept[0]["content"].startswith("bbb")
    assert truncated is True


def test_truncate_not_triggered_under_limits() -> None:
    """未超限时原样返回，且 truncated 为 False。"""
    messages = [ChatMessage(role="user", content="hi")]

    kept, truncated = AssistantService.truncate(messages)

    assert kept == [{"role": "user", "content": "hi"}]
    assert truncated is False


def test_truncate_keeps_exactly_twenty_without_flag() -> None:
    """恰好 20 条时不裁剪。"""
    messages = [ChatMessage(role="user", content=f"m{index}") for index in range(20)]

    kept, truncated = AssistantService.truncate(messages)

    assert len(kept) == 20
    assert truncated is False


def test_truncate_drops_leading_assistant_messages() -> None:
    """裁剪后若首条是 assistant，则丢弃到首条为 user。"""
    messages = [
        ChatMessage(role="assistant", content="a0"),
        ChatMessage(role="user", content="u1"),
        ChatMessage(role="assistant", content="a2"),
        ChatMessage(role="user", content="u3"),
    ]

    kept, truncated = AssistantService.truncate(messages)

    assert kept[0] == {"role": "user", "content": "u1"}
    assert truncated is True


async def test_list_models_returns_available_only(service: AssistantService) -> None:
    """模型列表只包含 status=available 的模型。"""
    models = await service.list_models()

    assert {model.model_id for model in models} == {"gpt-4o", "gpt-4o-mini", "glm-4"}


async def test_chat_uses_default_model_when_model_id_omitted(
    service: AssistantService, fake_client: object
) -> None:
    """未指定 model_id 时使用 is_default 的模型。"""
    result = await service.chat(
        ChatRequest(messages=[ChatMessage(role="user", content="你好")])
    )

    assert fake_client.last_kwargs["model"] == "gpt-4o"  # type: ignore[attr-defined]
    assert result.model == "gpt-4o"
    assert result.model_id == 1
    assert result.content == "你好，我是测试回答"


async def test_chat_uses_requested_model(service: AssistantService, fake_client: object) -> None:
    """指定 model_id 时使用该模型。"""
    await service.chat(
        ChatRequest(model_id=2, messages=[ChatMessage(role="user", content="hi")])
    )

    assert fake_client.last_kwargs["model"] == "gpt-4o-mini"  # type: ignore[attr-defined]


async def test_chat_rejects_unavailable_model(service: AssistantService) -> None:
    """指定不可用模型时返回 20002。"""
    with pytest.raises(BizException) as exc_info:
        await service.chat(
            ChatRequest(model_id=4, messages=[ChatMessage(role="user", content="hi")])
        )

    assert exc_info.value.code == 20002


async def test_chat_rejects_unknown_model_id(service: AssistantService) -> None:
    """指定不存在的 model_id 时返回 20002。"""
    with pytest.raises(BizException) as exc_info:
        await service.chat(
            ChatRequest(model_id=999, messages=[ChatMessage(role="user", content="hi")])
        )

    assert exc_info.value.code == 20002


async def test_chat_provider_without_key_returns_20003(service: AssistantService) -> None:
    """供应商未配置密钥时返回 20003。"""
    with pytest.raises(BizException) as exc_info:
        await service.chat(
            ChatRequest(model_id=3, messages=[ChatMessage(role="user", content="hi")])
        )

    assert exc_info.value.code == 20003


async def test_chat_upstream_error_maps_to_20001(
    service_with_error: AssistantService,
) -> None:
    """上游异常统一映射为 20001，不抛原始异常。"""
    with pytest.raises(BizException) as exc_info:
        await service_with_error.chat(
            ChatRequest(messages=[ChatMessage(role="user", content="hi")])
        )

    assert exc_info.value.code == 20001


async def test_chat_handles_empty_choices(service: AssistantService) -> None:
    """上游返回空 choices 时返回空内容而不是异常。"""
    service._client_factory = lambda _key, _base: _EscapedClient()  # type: ignore[assignment]

    result = await service.chat(
        ChatRequest(messages=[ChatMessage(role="user", content="hi")])
    )

    assert result.content == ""
    assert result.finish_reason is None
    assert result.usage is None


async def test_chat_falls_back_to_env_when_no_db_models(
    db_session: AsyncSession,
    fake_client: FakeClient,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """库中无可用模型且 .env 配置齐全时使用兜底模型。"""
    await db_session.execute(delete(LLMModel))
    await db_session.commit()
    monkeypatch.setattr(
        "src.modules.assistant.service.get_assistant_settings",
        lambda: SimpleNamespace(
            OPENAI_API_KEY="sk-env",
            OPENAI_BASE_URL="https://env.test/v1",
            OPENAI_MODEL="env-model",
        ),
    )
    service = AssistantService(
        db_session,
        client_factory=lambda _api_key, _base_url: fake_client,
    )

    result = await service.chat(
        ChatRequest(messages=[ChatMessage(role="user", content="hi")])
    )

    assert fake_client.last_kwargs["model"] == "env-model"
    assert result.model_id is None
    assert result.model == "env-model"


async def test_chat_without_models_and_env_returns_20002(
    db_session: AsyncSession,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """库中无可用模型且未配置 .env 时返回 20002。"""
    await db_session.execute(delete(LLMModel))
    await db_session.commit()
    monkeypatch.setattr(
        "src.modules.assistant.service.get_assistant_settings",
        lambda: SimpleNamespace(
            OPENAI_API_KEY="", OPENAI_BASE_URL="", OPENAI_MODEL=""
        ),
    )
    service = AssistantService(db_session)

    with pytest.raises(BizException) as exc_info:
        await service.chat(
            ChatRequest(messages=[ChatMessage(role="user", content="hi")])
        )

    assert exc_info.value.code == 20002
    assert "尚未配置可用模型" in exc_info.value.message


def test_assistant_settings_ignores_unrelated_env_keys(tmp_path: Path) -> None:
    """读取含无关键的 .env 时只取 OPENAI_*，不因其它配置报错。"""
    env_file = tmp_path / ".env"
    env_file.write_text(
        "APP_NAME=demo\nDB_HOST=127.0.0.1\nREDIS_HOST=localhost\n"
        "OPENAI_API_KEY=sk-x\nOPENAI_MODEL=gpt-4o\n",
        encoding="utf-8",
    )

    settings = AssistantSettings(_env_file=env_file)

    assert settings.OPENAI_API_KEY == "sk-x"
    assert settings.OPENAI_MODEL == "gpt-4o"


async def test_chat_handles_none_content(db_session: AsyncSession) -> None:
    """上游 content 为 None 时返回空字符串。"""
    none_content = SimpleNamespace(
        choices=[
            SimpleNamespace(
                message=SimpleNamespace(content=None),
                finish_reason="length",
            )
        ],
        usage=None,
    )
    client = FakeClient(response=none_content)
    service = AssistantService(
        db_session,
        client_factory=lambda _api_key, _base_url: client,
    )

    result = await service.chat(
        ChatRequest(messages=[ChatMessage(role="user", content="hi")])
    )

    assert result.content == ""
    assert result.finish_reason == "length"
    assert result.usage is None


class _EscapedClient:
    """返回空 choices 的假客户端。"""

    class _Completions:
        async def create(self, **_kwargs: object) -> object:
            return type("Response", (), {"choices": [], "usage": None})()

    class _Chat:
        def __init__(self) -> None:
            self.completions = _EscapedClient._Completions()

    def __init__(self) -> None:
        self.chat = _EscapedClient._Chat()

    async def close(self) -> None:
        return None
