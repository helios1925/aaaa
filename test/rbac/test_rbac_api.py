"""RBAC 权限自检接口 ``POST /api/v1/rbac/check`` 的接口测试。

覆盖超管豁免、精确码、通配码、默认拒绝、未登录与非法权限码。
接口仅需登录，不声明额外权限码。
"""

from __future__ import annotations

import pytest
from httpx import AsyncClient
from sqlalchemy import delete, insert, select
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from src.modules.permission.model import Permission
from src.modules.role.model import role_permissions, user_roles
from test.rbac.conftest import OPERATOR_ROLE_ID, READER_ROLE_ID, SeedContext

PLAIN_USER_ID = 8


@pytest.mark.parametrize(
    ("username", "code", "allowed", "matched_by"),
    [
        # 超管：任意权限码均放行，且不查询权限表
        ("admin", "agent:delete", True, "superuser"),
        # operator：持有只读精确码
        ("ops", "agent:list", True, "exact"),
        # operator：不具备任何写权限
        ("ops", "agent:create", False, None),
        # 仅持有 agent:* 通配码
        ("wild", "agent:delete", True, "wildcard"),
        # 通配码不跨模块
        ("wild", "tool:list", False, None),
        # 普通用户无任何角色：默认拒绝
        ("plain", "agent:list", False, None),
        # 通配码本身可作为查询目标：持有 agent:* 即精确命中 agent:*
        ("wild", "agent:*", True, "exact"),
        ("ops", "agent:*", False, None),
        # 多角色并集
        ("multi", "agent:list", True, "exact"),
        ("multi", "agent:create", True, "exact"),
    ],
)
async def test_check_permission(
    api: tuple[AsyncClient, SeedContext],
    username: str,
    code: str,
    allowed: bool,
    matched_by: str | None,
) -> None:
    """按种子用户的权限配置返回判定结果。"""
    client, ctx = api

    response = await client.post(
        "/api/v1/rbac/check", json={"code": code}, headers=ctx.headers(username)
    )

    assert response.status_code == 200
    body = response.json()
    assert body["code"] == 200
    assert body["data"] == {
        "code": code,
        "allowed": allowed,
        "is_superuser": username in {"admin", "norole"},
        "matched_by": matched_by,
    }


async def test_check_requires_login(api: tuple[AsyncClient, SeedContext]) -> None:
    """未携带令牌时返回 401 而非 403。"""
    client, _ctx = api

    response = await client.post("/api/v1/rbac/check", json={"code": "agent:list"})

    assert response.status_code == 401
    assert response.json()["code"] == 401


async def test_revoked_permission_takes_effect_on_next_request(
    api_with_db: tuple[AsyncClient, SeedContext, async_sessionmaker[AsyncSession]],
) -> None:
    """撤销权限后，同一令牌的下一次业务请求立即返回 403。"""
    client, ctx, session_factory = api_with_db
    headers = ctx.headers("ops")

    first = await client.get("/api/v1/agents", headers=headers)
    assert first.status_code == 200

    async with session_factory() as session:
        permission = await session.execute(
            select(Permission).where(Permission.code == "agent:list")
        )
        permission_id = permission.scalar_one().id
        await session.execute(
            delete(role_permissions).where(
                role_permissions.c.role_id == OPERATOR_ROLE_ID,
                role_permissions.c.permission_id == permission_id,
            )
        )
        await session.commit()

    second = await client.get("/api/v1/agents", headers=headers)
    assert second.status_code == 403
    assert second.json()["message"] == "无权限：agent:list"


async def test_plain_user_denied_then_allowed_after_grant(
    api_with_db: tuple[AsyncClient, SeedContext, async_sessionmaker[AsyncSession]],
) -> None:
    """无任何权限的普通用户先 403，授予角色后同一令牌立即 200（PRD 15.2）。"""
    client, ctx, session_factory = api_with_db
    headers = ctx.headers("plain")

    denied = await client.get("/api/v1/agents", headers=headers)
    assert denied.status_code == 403
    assert denied.json()["message"] == "无权限：agent:list"

    async with session_factory() as session:
        await session.execute(
            insert(user_roles).values(
                user_id=PLAIN_USER_ID,
                role_id=READER_ROLE_ID,
            )
        )
        await session.commit()

    allowed = await client.get("/api/v1/agents", headers=headers)
    assert allowed.status_code == 200


@pytest.mark.parametrize("code", ["", "agent", ":list", "agent:", "Agent:List"])
async def test_check_rejects_malformed_code(
    api: tuple[AsyncClient, SeedContext], code: str
) -> None:
    """非法权限码在参数校验阶段被拒绝（422）。"""
    client, ctx = api

    response = await client.post(
        "/api/v1/rbac/check", json={"code": code}, headers=ctx.headers("admin")
    )

    assert response.status_code == 422
