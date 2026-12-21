"""超管豁免与模块级通配权限（``<module>:*``）测试。"""

from __future__ import annotations

import pytest


@pytest.mark.parametrize(
    "method,path,kwargs",
    [
        ("GET", "/api/v1/users", {}),
        ("GET", "/api/v1/agents", {}),
        ("POST", "/api/v1/users",
         {"json": {"username": "by_superuser", "email": "by_superuser@example.com",
                   "password": "123456"}}),
    ],
    ids=["GET /users", "GET /agents", "POST /users"],
)
async def test_superuser_bypasses_permission_checks(api, method, path, kwargs):
    """超管（即使没有任何角色）访问任意接口都不会被 401 / 403 拦截。"""
    client, ctx = api

    resp = await client.request(method, path, headers=ctx.headers("norole"), **kwargs)

    assert resp.status_code not in (401, 403), (
        f"{method} {path} 超管应豁免，实际 {resp.status_code}: {resp.text}"
    )


@pytest.mark.parametrize(
    "method,path,kwargs",
    [
        ("GET", "/api/v1/agents", {}),
        ("GET", "/api/v1/agents/1", {}),
        ("POST", "/api/v1/agents", {"json": {"name": "wild-agent", "type": "conversation"}}),
    ],
    ids=["GET /agents", "GET /agents/1", "POST /agents"],
)
async def test_module_wildcard_grants_agent_access(api, method, path, kwargs):
    """仅持有 agent:* 的用户可访问 agent 模块的全部操作。"""
    client, ctx = api

    resp = await client.request(method, path, headers=ctx.headers("wild"), **kwargs)

    assert resp.status_code not in (401, 403), (
        f"{method} {path} 通配权限应放行，实际 {resp.status_code}: {resp.text}"
    )


@pytest.mark.parametrize("path", ["/api/v1/users", "/api/v1/roles/", "/api/v1/tools"])
async def test_module_wildcard_does_not_grant_other_modules(api, path):
    """agent:* 不通用于其它模块：访问 user/role/tool 模块 → 403。"""
    client, ctx = api

    resp = await client.get(path, headers=ctx.headers("wild"))

    assert resp.status_code == 403, f"GET {path} 期望 403，实际 {resp.status_code}"
    body = resp.json()
    assert body["code"] == 403
    assert body["message"].startswith("无权限：")
    assert body["data"] is None


async def test_wildcard_forbidden_message_contains_required_code(api):
    """越权访问时提示精确的缺失权限码（user:list）。"""
    client, ctx = api

    resp = await client.get("/api/v1/users", headers=ctx.headers("wild"))

    assert resp.status_code == 403
    assert "无权限：user:list" in resp.json()["message"]


async def test_superuser_without_role_still_has_no_permission_codes(api):
    """超管豁免发生在权限码判定之前：数据库中没有角色/权限也能放行。"""
    client, ctx = api

    me = await client.get("/api/v1/auth/me", headers=ctx.headers("norole"))
    assert me.status_code == 200
    data = me.json()["data"]
    assert data["permissions"] == []
    assert data["is_superuser"] is True

    allowed = await client.get("/api/v1/agents/1", headers=ctx.headers("norole"))
    assert allowed.status_code not in (401, 403)
