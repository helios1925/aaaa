"""RBAC 授权单元测试的公共夹具。

隔离策略：
- 内存 SQLite（``sqlite+aiosqlite://`` + ``StaticPool``），每个用例一套全新库；
- 通过 ``app.dependency_overrides[get_db]`` 注入测试会话；
- 种子数据复用 ``init_data`` 中的 ``PERM_DEFS`` / ``OPERATOR_READONLY_PERMS``，
  保证测试与生产初始化数据同源；
- 不依赖 MySQL / Redis / MinIO（Redis 由项目内的 fakeredis 提供）。
"""

from __future__ import annotations

import sys
from dataclasses import dataclass, field
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import AsyncIterator

import jwt
import pytest_asyncio
import fakeredis.aioredis
from httpx import ASGITransport, AsyncClient
from sqlalchemy import insert
from sqlalchemy.ext.asyncio import (
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)
from sqlalchemy.pool import StaticPool

PROJECT_ROOT = Path(__file__).resolve().parents[2]
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

import init_data  # noqa: E402,F401  触发全部 ORM 模型注册（Base.metadata）
from init_data import OPERATOR_READONLY_PERMS, PERM_DEFS  # noqa: E402

from src.core.base_model import Base  # noqa: E402
from src.core.deps import get_db  # noqa: E402
from src.infra.redis_cache import get_redis_client  # noqa: E402
from src.main import app  # noqa: E402
from src.modules.permission.model import Permission  # noqa: E402
from src.modules.role.model import (  # noqa: E402
    Role,
    role_permissions,
    user_roles,
)
from src.modules.user.model import User  # noqa: E402
from src.utils.jwt_utils import ALGORITHM, SECRET_KEY, encode_jwt  # noqa: E402
from src.utils.password_utils import hash_password  # noqa: E402

# bcrypt 计算成本较高，整个测试会话只计算一次哈希
PASSWORD = "123456"
HASHED_PASSWORD = hash_password(PASSWORD)

WILDCARD_PERMISSION_CODE = "agent:*"
ADMIN_ROLE_CODE = "admin"
OPERATOR_ROLE_CODE = "operator"
WILDCARD_ROLE_CODE = "wildcard"
CREATOR_ROLE_CODE = "agent_creator"
READER_ROLE_CODE = "agent_reader"

# 显式主键：使测试不依赖 SQLite 自增变体（BigInteger.with_variant），
# 从而在任意检出（含未修改 base_model 的环境）都能独立运行。
ADMIN_ROLE_ID = 1
OPERATOR_ROLE_ID = 2
WILDCARD_ROLE_ID = 3
CREATOR_ROLE_ID = 4
READER_ROLE_ID = 5
WILDCARD_PERMISSION_ID = len(PERM_DEFS) + 1


def make_token(user_id: int, username: str) -> str:
    """签发一个与生产登录一致的访问令牌。"""
    return encode_jwt({"sub": str(user_id), "username": username})


def make_expired_token(user_id: int) -> str:
    """构造一个签名合法但已过期的访问令牌。"""
    now = datetime.now(timezone.utc)
    payload = {
        "sub": str(user_id),
        "username": "expired",
        "iat": now - timedelta(minutes=31),
        "exp": now - timedelta(minutes=1),
    }
    return jwt.encode(payload, key=SECRET_KEY, algorithm=ALGORITHM)


@dataclass
class SeedContext:
    """测试种子数据上下文：用户 ID 与对应的访问令牌。"""

    ids: dict[str, int] = field(default_factory=dict)
    tokens: dict[str, str] = field(default_factory=dict)
    expired_token: str = ""

    def headers(self, username: str) -> dict[str, str]:
        """返回携带指定用户令牌的请求头。"""
        return {"Authorization": f"Bearer {self.tokens[username]}"}


async def _seed(session: AsyncSession) -> SeedContext:
    """写入权限、角色、用户及其关联关系。"""
    permissions = [
        Permission(id=index, code=code, name=name, description=description or None)
        for index, (code, name, description) in enumerate(PERM_DEFS, start=1)
    ]
    session.add_all(permissions)
    await session.flush()
    permission_ids = {perm.code: perm.id for perm in permissions}

    admin_role = Role(
        id=ADMIN_ROLE_ID, code=ADMIN_ROLE_CODE, name="管理员", description="系统管理员"
    )
    operator_role = Role(
        id=OPERATOR_ROLE_ID,
        code=OPERATOR_ROLE_CODE,
        name="运营人员",
        description="日常业务操作人员",
    )
    wildcard_role = Role(
        id=WILDCARD_ROLE_ID,
        code=WILDCARD_ROLE_CODE,
        name="通配角色",
        description="仅持有 agent:* 权限",
    )
    creator_role = Role(
        id=CREATOR_ROLE_ID,
        code=CREATOR_ROLE_CODE,
        name="Agent 创建者",
        description="仅持有 agent:create 精确权限",
    )
    reader_role = Role(
        id=READER_ROLE_ID,
        code=READER_ROLE_CODE,
        name="Agent 只读",
        description="仅持有 agent:list 精确权限",
    )
    session.add_all(
        [admin_role, operator_role, wildcard_role, creator_role, reader_role]
    )
    await session.flush()

    wildcard_permission = Permission(
        id=WILDCARD_PERMISSION_ID,
        code=WILDCARD_PERMISSION_CODE,
        name="Agent 全部权限",
        description="模块级通配权限",
    )
    session.add(wildcard_permission)
    await session.flush()

    await session.execute(
        insert(role_permissions),
        [
            {"role_id": admin_role.id, "permission_id": permission_id}
            for permission_id in permission_ids.values()
        ],
    )
    await session.execute(
        insert(role_permissions),
        [
            {"role_id": operator_role.id, "permission_id": permission_ids[code]}
            for code in sorted(OPERATOR_READONLY_PERMS)
        ],
    )
    await session.execute(
        insert(role_permissions),
        [{"role_id": wildcard_role.id, "permission_id": wildcard_permission.id}],
    )
    await session.execute(
        insert(role_permissions),
        [
            {
                "role_id": creator_role.id,
                "permission_id": permission_ids["agent:create"],
            },
            {
                "role_id": reader_role.id,
                "permission_id": permission_ids["agent:list"],
            },
        ],
    )

    users = {
        "admin": User(
            id=1,
            username="admin",
            email="admin@example.com",
            hashed_password=HASHED_PASSWORD,
            is_active=True,
            is_superuser=True,
        ),
        "ops": User(
            id=2,
            username="ops",
            email="ops@example.com",
            hashed_password=HASHED_PASSWORD,
            is_active=True,
            is_superuser=False,
        ),
        # 超管但无任何角色：验证“超管豁免”
        "norole": User(
            id=3,
            username="norole",
            email="norole@example.com",
            hashed_password=HASHED_PASSWORD,
            is_active=True,
            is_superuser=True,
        ),
        # 普通用户，仅持有 agent:* 通配权限
        "wild": User(
            id=4,
            username="wild",
            email="wild@example.com",
            hashed_password=HASHED_PASSWORD,
            is_active=True,
            is_superuser=False,
        ),
        # 已禁用用户：验证 401
        "disabled": User(
            id=5,
            username="disabled",
            email="disabled@example.com",
            hashed_password=HASHED_PASSWORD,
            is_active=False,
            is_superuser=False,
        ),
        # 仅持有 agent:create 精确权限：验证精确码放行
        "creator": User(
            id=6,
            username="creator",
            email="creator@example.com",
            hashed_password=HASHED_PASSWORD,
            is_active=True,
            is_superuser=False,
        ),
        # 同时持有 agent:create 与 agent:list 两个角色：验证多角色权限并集
        "multi": User(
            id=7,
            username="multi",
            email="multi@example.com",
            hashed_password=HASHED_PASSWORD,
            is_active=True,
            is_superuser=False,
        ),
        # 普通用户且无任何角色：验证默认拒绝，以及授权后同一令牌放行
        "plain": User(
            id=8,
            username="plain",
            email="plain@example.com",
            hashed_password=HASHED_PASSWORD,
            is_active=True,
            is_superuser=False,
        ),
    }
    session.add_all(users.values())
    await session.flush()

    assign = {
        "admin": [ADMIN_ROLE_ID],
        "ops": [OPERATOR_ROLE_ID],
        "wild": [WILDCARD_ROLE_ID],
        "creator": [CREATOR_ROLE_ID],
        "multi": [CREATOR_ROLE_ID, READER_ROLE_ID],
    }
    for username, role_ids in assign.items():
        await session.execute(
            insert(user_roles),
            [
                {"user_id": users[username].id, "role_id": role_id}
                for role_id in role_ids
            ],
        )

    await session.commit()

    ctx = SeedContext(
        ids={name: user.id for name, user in users.items()},
        tokens={
            name: make_token(user.id, user.username)
            for name, user in users.items()
            if user.is_active
        },
        expired_token=make_expired_token(users["admin"].id),
    )
    return ctx


async def _client_with_db() -> AsyncIterator[
    tuple[AsyncClient, SeedContext, async_sessionmaker[AsyncSession]]
]:
    """构造绑定到独立内存数据库的客户端、种子上下文与会话工厂。"""
    engine = create_async_engine(
        "sqlite+aiosqlite://",
        poolclass=StaticPool,
        connect_args={"check_same_thread": False},
    )
    session_factory = async_sessionmaker(
        engine, class_=AsyncSession, expire_on_commit=False
    )

    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    async with session_factory() as session:
        ctx = await _seed(session)

    async def override_get_db() -> AsyncIterator[AsyncSession]:
        async with session_factory() as session:
            try:
                yield session
                await session.commit()
            except Exception:
                await session.rollback()
                raise

    app.dependency_overrides[get_db] = override_get_db

    fake_redis = fakeredis.aioredis.FakeRedis(decode_responses=True)

    async def override_get_redis_client() -> object:
        return fake_redis

    app.dependency_overrides[get_redis_client] = override_get_redis_client
    transport = ASGITransport(app=app)
    try:
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            yield client, ctx, session_factory
    finally:
        app.dependency_overrides.pop(get_db, None)
        app.dependency_overrides.pop(get_redis_client, None)
        await fake_redis.aclose()
        await engine.dispose()


@pytest_asyncio.fixture
async def api() -> AsyncIterator[tuple[AsyncClient, SeedContext]]:
    """提供绑定到独立内存数据库的 HTTP 客户端与种子上下文。"""
    async for client, ctx, _session_factory in _client_with_db():
        yield client, ctx


@pytest_asyncio.fixture
async def api_with_db() -> AsyncIterator[
    tuple[AsyncClient, SeedContext, async_sessionmaker[AsyncSession]]
]:
    """在 ``api`` 基础上额外暴露会话工厂，供权限变更即时生效的用例使用。"""
    async for client, ctx, session_factory in _client_with_db():
        yield client, ctx, session_factory


@pytest_asyncio.fixture
async def db_session() -> AsyncIterator[AsyncSession]:
    """提供一套独立种子数据的数据库会话，供数据访问层测试直接使用。"""
    engine = create_async_engine(
        "sqlite+aiosqlite://",
        poolclass=StaticPool,
        connect_args={"check_same_thread": False},
    )
    session_factory = async_sessionmaker(
        engine, class_=AsyncSession, expire_on_commit=False
    )

    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    try:
        async with session_factory() as session:
            await _seed(session)
            yield session
    finally:
        await engine.dispose()
