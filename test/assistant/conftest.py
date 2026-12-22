"""智能助手模块测试的公共夹具。

隔离策略：
- 内存 SQLite（``sqlite+aiosqlite://`` + ``StaticPool``），每个用例独立建库；
- 上游 OpenAI 客户端通过 ``client_factory`` 注入假实现，不访问真实网络；
- 接口测试通过 ``app.dependency_overrides`` 注入测试会话与假客户端。
"""

from __future__ import annotations

from collections.abc import AsyncIterator
from dataclasses import dataclass, field
from types import SimpleNamespace
from typing import Any

import pytest_asyncio
from httpx import ASGITransport, AsyncClient
from sqlalchemy import insert
from sqlalchemy.ext.asyncio import (
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)
from sqlalchemy.pool import StaticPool

from src.core.base_model import Base
from src.core.deps import get_db
from src.main import app
from src.modules.assistant.api import get_assistant_service
from src.modules.assistant.service import AssistantService
from src.modules.model.model import LLMModel
from src.modules.permission.model import Permission
from src.modules.provider.model import ModelProvider
from src.modules.role.model import Role, role_permissions, user_roles
from src.modules.user.model import User
from src.utils.jwt_utils import encode_jwt

# 用户与角色主键
ADMIN_USER_ID = 1
CHATTY_USER_ID = 2
PLAIN_USER_ID = 3
CHATTY_ROLE_ID = 1
ASSISTANT_PERMISSION_ID = 1


def make_token(user_id: int, username: str) -> str:
    """签发与生产登录一致的访问令牌。"""
    return encode_jwt({"sub": str(user_id), "username": username})


@dataclass
class SeedContext:
    """测试种子上下文：用户主键与令牌。"""

    ids: dict[str, int] = field(default_factory=dict)
    tokens: dict[str, str] = field(default_factory=dict)

    def headers(self, username: str) -> dict[str, str]:
        """返回携带指定用户令牌的请求头。"""
        return {"Authorization": f"Bearer {self.tokens[username]}"}


def make_response(content: str = "你好，我是测试回答") -> Any:
    """构造一个与 OpenAI 响应同形的假响应对象。"""
    return SimpleNamespace(
        choices=[
            SimpleNamespace(
                message=SimpleNamespace(content=content),
                finish_reason="stop",
            )
        ],
        usage=SimpleNamespace(prompt_tokens=1, completion_tokens=2, total_tokens=3),
    )


class FakeClient:
    """记录调用参数的假 OpenAI 客户端。"""

    def __init__(self, response: Any | None = None, error: Exception | None = None) -> None:
        self.last_kwargs: dict[str, Any] = {}
        self.target_args: tuple[str, str | None] | None = None
        self.closed = False
        self._response = response if response is not None else make_response()
        self._error = error
        self.chat = SimpleNamespace(
            completions=SimpleNamespace(create=self._create),
        )

    def use_target(self, api_key: str, base_url: str | None) -> FakeClient:
        """记录客户端工厂收到的密钥与地址，并返回自身。"""
        self.target_args = (api_key, base_url)
        return self

    def fail_with(self, error: Exception) -> None:
        """让下一次调用抛出指定异常。"""
        self._error = error

    async def _create(self, **kwargs: Any) -> Any:
        self.last_kwargs = kwargs
        if self._error is not None:
            raise self._error
        return self._response

    async def close(self) -> None:
        self.closed = True


async def _seed(session: AsyncSession, with_models: bool = True) -> SeedContext:
    """写入供应商、模型、权限、角色与用户种子。"""
    if with_models:
        provider_a = ModelProvider(
            id=1,
            name="测试供应商A",
            type="openai",
            status="connected",
            endpoint="https://example.test/v1",
            api_key="sk-test",
            description="有密钥",
        )
        provider_b = ModelProvider(
            id=2,
            name="测试供应商B",
            type="openai",
            status="connected",
            endpoint="https://example.test/v1",
            api_key=None,
            description="无密钥",
        )
        session.add_all([provider_a, provider_b])
        await session.flush()

        session.add_all(
            [
                LLMModel(
                    id=1,
                    name="GPT-4o",
                    model_id="gpt-4o",
                    provider_id=1,
                    status="available",
                    context_length=128000,
                    is_default=True,
                ),
                LLMModel(
                    id=2,
                    name="GPT-4o Mini",
                    model_id="gpt-4o-mini",
                    provider_id=1,
                    status="available",
                    context_length=128000,
                    is_default=False,
                ),
                LLMModel(
                    id=3,
                    name="GLM-4",
                    model_id="glm-4",
                    provider_id=2,
                    status="available",
                    context_length=128000,
                    is_default=False,
                ),
                LLMModel(
                    id=4,
                    name="已下线模型",
                    model_id="dead-model",
                    provider_id=1,
                    status="unavailable",
                    context_length=8192,
                    is_default=False,
                ),
            ]
        )

    permission = Permission(
        id=ASSISTANT_PERMISSION_ID,
        code="assistant:chat",
        name="使用智能助手",
    )
    role = Role(id=CHATTY_ROLE_ID, code="chatty", name="助手可用")
    session.add_all([permission, role])
    await session.flush()
    await session.execute(
        insert(role_permissions).values(
            role_id=CHATTY_ROLE_ID,
            permission_id=ASSISTANT_PERMISSION_ID,
        )
    )

    users = {
        "admin": User(
            id=ADMIN_USER_ID,
            username="admin",
            email="admin@example.com",
            hashed_password="x",
            is_active=True,
            is_superuser=True,
        ),
        "chatty": User(
            id=CHATTY_USER_ID,
            username="chatty",
            email="chatty@example.com",
            hashed_password="x",
            is_active=True,
            is_superuser=False,
        ),
        "plain": User(
            id=PLAIN_USER_ID,
            username="plain",
            email="plain@example.com",
            hashed_password="x",
            is_active=True,
            is_superuser=False,
        ),
    }
    session.add_all(users.values())
    await session.flush()
    await session.execute(
        insert(user_roles).values(user_id=CHATTY_USER_ID, role_id=CHATTY_ROLE_ID)
    )
    await session.commit()

    return SeedContext(
        ids={name: user.id for name, user in users.items()},
        tokens={
            name: make_token(user.id, user.username) for name, user in users.items()
        },
    )


def _new_engine() -> tuple[Any, async_sessionmaker[AsyncSession]]:
    """创建一套独立的内存数据库引擎与会话工厂。"""
    engine = create_async_engine(
        "sqlite+aiosqlite://",
        poolclass=StaticPool,
        connect_args={"check_same_thread": False},
    )
    session_factory = async_sessionmaker(
        engine, class_=AsyncSession, expire_on_commit=False
    )
    return engine, session_factory


@pytest_asyncio.fixture
async def db_session() -> AsyncIterator[AsyncSession]:
    """提供一套独立的内存数据库会话（服务层测试用）。"""
    engine, session_factory = _new_engine()

    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    try:
        async with session_factory() as session:
            await _seed(session)
            yield session
    finally:
        await engine.dispose()


@pytest_asyncio.fixture
async def fake_client() -> FakeClient:
    """默认的假客户端：返回固定回答。"""
    return FakeClient()


@pytest_asyncio.fixture
async def service(db_session: AsyncSession, fake_client: FakeClient) -> AssistantService:
    """绑定假客户端的助手服务。"""
    return AssistantService(
        db_session,
        client_factory=lambda _api_key, _base_url: fake_client,
    )


@pytest_asyncio.fixture
async def service_with_error(db_session: AsyncSession) -> AssistantService:
    """上游必定报错的助手服务。"""
    failing = FakeClient(error=RuntimeError("upstream boom"))
    return AssistantService(
        db_session,
        client_factory=lambda _api_key, _base_url: failing,
    )


async def _client_with_db(
    with_models: bool,
) -> AsyncIterator[tuple[AsyncClient, SeedContext, FakeClient]]:
    """构造绑定独立数据库与假客户端的 HTTP 客户端。"""
    engine, session_factory = _new_engine()
    fake_client = FakeClient()

    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    async with session_factory() as session:
        ctx = await _seed(session, with_models=with_models)

    async def override_get_db() -> AsyncIterator[AsyncSession]:
        async with session_factory() as session:
            try:
                yield session
                await session.commit()
            except Exception:
                await session.rollback()
                raise

    async def override_service() -> AsyncIterator[AssistantService]:
        async with session_factory() as session:
            yield AssistantService(
                session,
                client_factory=lambda api_key, base_url: fake_client.use_target(
                    api_key, base_url
                ),
            )

    app.dependency_overrides[get_db] = override_get_db
    app.dependency_overrides[get_assistant_service] = override_service
    transport = ASGITransport(app=app)
    try:
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            yield client, ctx, fake_client
    finally:
        app.dependency_overrides.pop(get_db, None)
        app.dependency_overrides.pop(get_assistant_service, None)
        await engine.dispose()


@pytest_asyncio.fixture
async def api() -> AsyncIterator[tuple[AsyncClient, SeedContext, FakeClient]]:
    """提供带模型种子的 HTTP 客户端。"""
    async for item in _client_with_db(with_models=True):
        yield item


@pytest_asyncio.fixture
async def api_without_models() -> AsyncIterator[tuple[AsyncClient, SeedContext, FakeClient]]:
    """提供没有任何模型种子的 HTTP 客户端，用于验证无模型路径。"""
    async for item in _client_with_db(with_models=False):
        yield item
