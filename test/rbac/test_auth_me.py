"""``GET /api/v1/auth/me`` 返回结构与本用户权限集合的测试。"""

from __future__ import annotations

from init_data import OPERATOR_READONLY_PERMS, PERM_DEFS

EXPECTED_FIELDS = {
    "id",
    "username",
    "email",
    "is_active",
    "is_superuser",
    "roles",
    "permissions",
}


async def _get_me(client, ctx, username: str) -> dict:
    resp = await client.get("/api/v1/auth/me", headers=ctx.headers(username))
    assert resp.status_code == 200, resp.text
    body = resp.json()
    assert body["code"] == 200
    return body["data"]


async def test_me_structure(api):
    """响应字段完整，角色项为 {id, code, name}。"""
    client, ctx = api
    data = await _get_me(client, ctx, "admin")

    assert set(data) == EXPECTED_FIELDS
    assert data["id"] == ctx.ids["admin"]
    assert data["username"] == "admin"
    assert data["email"] == "admin@example.com"
    assert data["is_active"] is True
    assert data["is_superuser"] is True
    assert isinstance(data["permissions"], list)
    assert data["roles"], "admin 应绑定 admin 角色"
    for role in data["roles"]:
        assert set(role) == {"id", "code", "name"}
        assert isinstance(role["id"], int)
        assert isinstance(role["code"], str)
        assert isinstance(role["name"], str)


async def test_admin_me_has_all_permissions(api):
    """admin 角色拥有 PERM_DEFS 中的全部 47 个权限码。"""
    client, ctx = api
    data = await _get_me(client, ctx, "admin")

    assert len(PERM_DEFS) == 47
    assert len(data["permissions"]) == 47
    assert set(data["permissions"]) == {code for code, _, _ in PERM_DEFS}
    assert "user:create" in data["permissions"]
    assert "role:assign-permission" in data["permissions"]
    assert "agent:rollback" in data["permissions"]
    assert "assistant:chat" in data["permissions"]


async def test_operator_me_has_only_readonly_permissions(api):
    """operator 返回 11 个默认权限码，且按字典序排序。"""
    client, ctx = api
    data = await _get_me(client, ctx, "ops")

    assert data["is_superuser"] is False
    assert [role["code"] for role in data["roles"]] == ["operator"]
    assert len(OPERATOR_READONLY_PERMS) == 11
    assert data["permissions"] == sorted(OPERATOR_READONLY_PERMS)
    assert "assistant:chat" in data["permissions"]
    assert "user:create" not in data["permissions"]


async def test_superuser_without_role_has_empty_permissions(api):
    """超管无角色时 permissions 为空，但 is_superuser 为 true（靠豁免放行）。"""
    client, ctx = api
    data = await _get_me(client, ctx, "norole")

    assert data["is_superuser"] is True
    assert data["roles"] == []
    assert data["permissions"] == []


async def test_wildcard_user_permissions(api):
    """通配角色用户的 permissions 仅含 agent:*。"""
    client, ctx = api
    data = await _get_me(client, ctx, "wild")

    assert data["is_superuser"] is False
    assert [role["code"] for role in data["roles"]] == ["wildcard"]
    assert data["permissions"] == ["agent:*"]


async def test_me_requires_login(api):
    """未登录访问 /auth/me → 401。"""
    client, _ = api
    resp = await client.get("/api/v1/auth/me")

    assert resp.status_code == 401
    assert resp.json()["code"] == 401
