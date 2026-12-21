"""精确权限放行、多角色权限并集与登录失败语义的补充测试。"""

from __future__ import annotations

import pytest

AGENT_PAYLOAD = {"name": "精确权限测试 Agent", "type": "conversation"}


async def test_creator_with_precise_permission_can_create_agent(api) -> None:
    """仅持有 ``agent:create`` 精确权限的普通用户可创建 Agent。"""
    client, ctx = api

    resp = await client.post(
        "/api/v1/agents", json=AGENT_PAYLOAD, headers=ctx.headers("creator")
    )

    assert resp.status_code == 200, resp.text
    body = resp.json()
    assert body["code"] == 200
    assert body["data"]["name"] == AGENT_PAYLOAD["name"]


async def test_creator_with_precise_permission_cannot_list_agents(api) -> None:
    """仅有 ``agent:create`` 的用户缺少 ``agent:list``，读取列表应 403。"""
    client, ctx = api

    resp = await client.get("/api/v1/agents", headers=ctx.headers("creator"))

    assert resp.status_code == 403
    assert resp.json()["code"] == 403
    assert "无权限：agent:list" in resp.json()["message"]


async def test_multi_role_permissions_are_unioned(api) -> None:
    """同时持有 agent:create 与 agent:list 两个角色时，两项权限都生效。"""
    client, ctx = api
    headers = ctx.headers("multi")

    list_resp = await client.get("/api/v1/agents", headers=headers)
    create_resp = await client.post("/api/v1/agents", json=AGENT_PAYLOAD, headers=headers)

    assert list_resp.status_code == 200, list_resp.text
    assert create_resp.status_code == 200, create_resp.text


async def test_multi_role_me_returns_union(api) -> None:
    """``/auth/me`` 返回多角色权限并集。"""
    client, ctx = api

    resp = await client.get("/api/v1/auth/me", headers=ctx.headers("multi"))

    assert resp.status_code == 200, resp.text
    assert set(resp.json()["data"]["permissions"]) == {"agent:create", "agent:list"}


@pytest.mark.parametrize("username", ["creator", "multi"])
async def test_login_failure_keeps_http_200_and_business_code(api, username: str) -> None:
    """验证码不存在时登录失败保持 HTTP 200 + 业务码 10001（不返回 401）。"""
    client, _ = api

    resp = await client.post(
        "/api/v1/auth/login",
        json={
            "username": username,
            "password": "123456",
            "captcha_key": "not-exist-key",
            "captcha_code": "ABCD",
        },
    )

    assert resp.status_code == 200, resp.text
    body = resp.json()
    assert body["code"] == 10001
    assert body["data"] is None
