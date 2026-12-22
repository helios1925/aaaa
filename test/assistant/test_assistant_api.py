"""智能助手 HTTP 接口测试。"""

from __future__ import annotations

import pytest
from httpx import AsyncClient

from src.modules.assistant.config import get_assistant_settings
from test.assistant.conftest import FakeClient, SeedContext

CHAT_URL = "/api/v1/assistant/chat"
MODELS_URL = "/api/v1/assistant/models"


def _user_message(content: str = "你好") -> dict[str, str]:
    return {"role": "user", "content": content}


async def test_chat_requires_login(
    api: tuple[AsyncClient, SeedContext, FakeClient],
) -> None:
    """未携带令牌返回 401。"""
    client, _ctx, _fake = api

    response = await client.post(CHAT_URL, json={"messages": [_user_message()]})

    assert response.status_code == 401


async def test_chat_requires_permission(
    api: tuple[AsyncClient, SeedContext, FakeClient],
) -> None:
    """已登录但无 assistant:chat 返回 403。"""
    client, ctx, _fake = api

    response = await client.post(
        CHAT_URL, json={"messages": [_user_message()]}, headers=ctx.headers("plain")
    )

    assert response.status_code == 403
    assert response.json()["message"] == "无权限：assistant:chat"


async def test_chat_success(
    api: tuple[AsyncClient, SeedContext, FakeClient],
) -> None:
    """有权限用户可完成一次对话并拿到映射后的结果。"""
    client, ctx, fake_client = api

    response = await client.post(
        CHAT_URL, json={"messages": [_user_message()]}, headers=ctx.headers("chatty")
    )

    body = response.json()
    assert response.status_code == 200
    assert body["code"] == 200
    assert body["data"]["content"] == "你好，我是测试回答"
    assert body["data"]["model"] == "gpt-4o"
    assert body["data"]["model_id"] == 1
    assert body["data"]["truncated"] is False
    assert body["data"]["usage"] == {
        "prompt_tokens": 1,
        "completion_tokens": 2,
        "total_tokens": 3,
    }
    assert fake_client.last_kwargs["messages"] == [_user_message()]
    assert fake_client.last_kwargs["stream"] is False
    assert fake_client.target_args == ("sk-test", "https://example.test/v1")


async def test_models_endpoint_returns_available_models(
    api: tuple[AsyncClient, SeedContext, FakeClient],
) -> None:
    """模型列表只返回可用模型，字段精简。"""
    client, ctx, _fake = api

    response = await client.get(MODELS_URL, headers=ctx.headers("chatty"))

    assert response.status_code == 200
    data = response.json()["data"]
    assert {item["model_id"] for item in data} == {"gpt-4o", "gpt-4o-mini", "glm-4"}
    assert set(data[0]) == {"id", "model_id", "name", "context_length", "is_default"}


async def test_models_endpoint_requires_login(
    api: tuple[AsyncClient, SeedContext, FakeClient],
) -> None:
    """模型列表未登录返回 401。"""
    client, _ctx, _fake = api

    response = await client.get(MODELS_URL)

    assert response.status_code == 401


async def test_models_endpoint_requires_permission(
    api: tuple[AsyncClient, SeedContext, FakeClient],
) -> None:
    """模型列表无权限返回 403。"""
    client, ctx, _fake = api

    response = await client.get(MODELS_URL, headers=ctx.headers("plain"))

    assert response.status_code == 403


async def test_api_key_never_returned(
    api: tuple[AsyncClient, SeedContext, FakeClient],
) -> None:
    """响应中不出现供应商密钥。"""
    client, ctx, _fake = api

    models = await client.get(MODELS_URL, headers=ctx.headers("admin"))
    chat = await client.post(
        CHAT_URL, json={"messages": [_user_message()]}, headers=ctx.headers("admin")
    )

    assert "sk-test" not in models.text
    assert "sk-test" not in chat.text


async def test_chat_rejects_assistant_last_message(
    api: tuple[AsyncClient, SeedContext, FakeClient],
) -> None:
    """最后一条不是用户消息时参数校验失败（422）。"""
    client, ctx, _fake = api

    response = await client.post(
        CHAT_URL,
        json={"messages": [{"role": "assistant", "content": "x"}]},
        headers=ctx.headers("chatty"),
    )

    assert response.status_code == 422


async def test_chat_rejects_more_than_fifty_messages(
    api: tuple[AsyncClient, SeedContext, FakeClient],
) -> None:
    """超过 50 条消息时参数校验失败（422）。"""
    client, ctx, _fake = api
    messages = [_user_message(f"m{index}") for index in range(51)]

    response = await client.post(
        CHAT_URL, json={"messages": messages}, headers=ctx.headers("chatty")
    )

    assert response.status_code == 422


async def test_chat_truncates_history(
    api: tuple[AsyncClient, SeedContext, FakeClient],
) -> None:
    """超过 20 条时后端裁剪并返回 truncated=true。"""
    client, ctx, fake_client = api
    messages = [_user_message(f"m{index}") for index in range(25)]

    response = await client.post(
        CHAT_URL, json={"messages": messages}, headers=ctx.headers("chatty")
    )

    assert response.json()["data"]["truncated"] is True
    assert len(fake_client.last_kwargs["messages"]) == 20


async def test_chat_unavailable_model_returns_20002(
    api: tuple[AsyncClient, SeedContext, FakeClient],
) -> None:
    """指定不可用模型时 HTTP 200 + 20002。"""
    client, ctx, _fake = api

    response = await client.post(
        CHAT_URL,
        json={"model_id": 4, "messages": [_user_message()]},
        headers=ctx.headers("chatty"),
    )

    assert response.status_code == 200
    assert response.json()["code"] == 20002
    assert response.json()["message"] == "模型不可用或不存在"


async def test_chat_provider_without_key_returns_20003(
    api: tuple[AsyncClient, SeedContext, FakeClient],
) -> None:
    """供应商缺密钥时 HTTP 200 + 20003。"""
    client, ctx, _fake = api

    response = await client.post(
        CHAT_URL,
        json={"model_id": 3, "messages": [_user_message()]},
        headers=ctx.headers("chatty"),
    )

    assert response.status_code == 200
    assert response.json()["code"] == 20003
    assert response.json()["message"] == "该模型所属供应商未配置密钥"


async def test_chat_upstream_error_returns_20001(
    api: tuple[AsyncClient, SeedContext, FakeClient],
) -> None:
    """上游异常映射为 HTTP 200 + 20001，不返回 500。"""
    client, ctx, fake_client = api
    fake_client.fail_with(RuntimeError("upstream boom"))

    response = await client.post(
        CHAT_URL, json={"messages": [_user_message()]}, headers=ctx.headers("chatty")
    )

    assert response.status_code == 200
    assert response.json()["code"] == 20001
    assert response.json()["message"] == "模型调用失败，请稍后重试"


async def test_chat_without_models_returns_20002_not_500(
    api_without_models: tuple[AsyncClient, SeedContext, FakeClient],
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """库中无模型且未配置兜底时返回 20002，真实加载 .env 不报错。"""
    client, ctx, _fake = api_without_models
    monkeypatch.setenv("OPENAI_API_KEY", "")
    monkeypatch.setenv("OPENAI_BASE_URL", "")
    monkeypatch.setenv("OPENAI_MODEL", "")
    get_assistant_settings.cache_clear()

    try:
        response = await client.post(
            CHAT_URL,
            json={"messages": [_user_message()]},
            headers=ctx.headers("chatty"),
        )
    finally:
        get_assistant_settings.cache_clear()

    assert response.status_code == 200
    assert response.json()["code"] == 20002
    assert response.json()["message"] == "尚未配置可用模型，请联系管理员"
