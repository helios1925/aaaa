"""RBAC 授权矩阵测试：写接口 403、只读接口放行、登录态接口可用。

运营用户（operator）仅持有 10 个只读权限码，因此：
- 所有写接口必须在权限校验阶段返回 HTTP 403，且 message 为 ``无权限：<权限码>``；
- 所有只读 GET 接口必须放行（非 401 / 非 403）。
"""

from __future__ import annotations

import pytest

# (HTTP 方法, 路径, 请求参数, 所需权限码)
WRITE_CASES = [
    # user
    ("POST", "/api/v1/users",
     {"json": {"username": "newuser", "email": "new@example.com", "password": "123456"}},
     "user:create"),
    ("DELETE", "/api/v1/users/1", {}, "user:delete"),
    ("PUT", "/api/v1/users/1/roles", {"json": {"role_ids": [1]}}, "user:assign-role"),
    # role
    ("POST", "/api/v1/roles", {"json": {"code": "x", "name": "x"}}, "role:create"),
    ("PUT", "/api/v1/roles/1", {"json": {"name": "x"}}, "role:update"),
    ("DELETE", "/api/v1/roles/1", {}, "role:delete"),
    ("PUT", "/api/v1/roles/1/permissions", {"json": {"permission_ids": []}},
     "role:assign-permission"),
    # permission
    ("POST", "/api/v1/permissions", {"json": {"code": "x:y", "name": "x"}},
     "permission:create"),
    ("PUT", "/api/v1/permissions/1", {"json": {"name": "x"}}, "permission:update"),
    ("DELETE", "/api/v1/permissions/1", {}, "permission:delete"),
    # provider
    ("POST", "/api/v1/providers",
     {"json": {"name": "x", "type": "openai", "endpoint": "https://example.com"}},
     "provider:create"),
    ("PUT", "/api/v1/providers/1", {"json": {"name": "x"}}, "provider:update"),
    ("DELETE", "/api/v1/providers/1", {}, "provider:delete"),
    ("POST", "/api/v1/providers/1/test", {}, "provider:test"),
    # model
    ("POST", "/api/v1/models",
     {"json": {"name": "x", "model_id": "x", "provider_id": 1}}, "model:create"),
    ("PUT", "/api/v1/models/1", {"json": {"name": "x"}}, "model:update"),
    ("DELETE", "/api/v1/models/1", {}, "model:delete"),
    # prompt
    ("POST", "/api/v1/prompts", {"json": {"name": "x", "content": "c"}},
     "prompt:create"),
    ("PUT", "/api/v1/prompts/1", {"json": {"name": "x"}}, "prompt:update"),
    ("DELETE", "/api/v1/prompts/1", {}, "prompt:delete"),
    ("POST", "/api/v1/prompts/1/publish", {"json": {"changelog": ""}},
     "prompt:publish"),
    ("POST", "/api/v1/prompts/1/rollback", {"json": {"version_id": 1}},
     "prompt:rollback"),
    # knowledge
    ("POST", "/api/v1/knowledge-bases", {"json": {"name": "x"}},
     "knowledge:create"),
    ("PUT", "/api/v1/knowledge-bases/1", {"json": {"name": "x"}},
     "knowledge:update"),
    ("PUT", "/api/v1/knowledge-bases/1/config", {"json": {"top_k": 5}},
     "knowledge:update"),
    ("DELETE", "/api/v1/knowledge-bases/1", {}, "knowledge:delete"),
    ("POST", "/api/v1/knowledge-bases/1/documents",
     {"files": {"file": ("a.txt", b"hello", "text/plain")}}, "knowledge:upload"),
    ("DELETE", "/api/v1/knowledge-bases/1/documents/1", {}, "knowledge:delete"),
    ("POST", "/api/v1/knowledge-bases/1/documents/1/retry", {},
     "knowledge:upload"),
    ("PUT", "/api/v1/knowledge-bases/1/segments/1", {"json": {"content": "x"}},
     "knowledge:update"),
    ("DELETE", "/api/v1/knowledge-bases/1/segments/1", {}, "knowledge:delete"),
    ("POST", "/api/v1/knowledge-bases/1/retrieval-test", {"json": {"query": "x"}},
     "knowledge:test"),
    # tool
    ("POST", "/api/v1/tools", {"json": {"name": "x", "type": "builtin"}},
     "tool:create"),
    ("PUT", "/api/v1/tools/1", {"json": {"name": "x"}}, "tool:update"),
    ("DELETE", "/api/v1/tools/1", {}, "tool:delete"),
    ("POST", "/api/v1/tools/1/enable", {}, "tool:update"),
    ("POST", "/api/v1/tools/1/disable", {}, "tool:update"),
    ("POST", "/api/v1/tools/1/test", {"json": {"input": {}}}, "tool:test"),
    # agent
    ("POST", "/api/v1/agents", {"json": {"name": "x", "type": "conversation"}},
     "agent:create"),
    ("PUT", "/api/v1/agents/1", {"json": {"name": "x"}}, "agent:update"),
    ("DELETE", "/api/v1/agents/1", {}, "agent:delete"),
    ("POST", "/api/v1/agents/1/start", {}, "agent:publish"),
    ("POST", "/api/v1/agents/1/stop", {}, "agent:publish"),
    ("POST", "/api/v1/agents/1/publish", {"json": {"changelog": ""}},
     "agent:publish"),
    ("POST", "/api/v1/agents/1/rollback", {"json": {"version_id": 1}},
     "agent:rollback"),
]

READONLY_PATHS = [
    "/api/v1/users",
    "/api/v1/users/search",
    "/api/v1/users/1",
    "/api/v1/users/1/roles",
    "/api/v1/roles/",
    "/api/v1/roles/search",
    "/api/v1/roles/1",
    "/api/v1/permissions/",
    "/api/v1/permissions/search",
    "/api/v1/permissions/1",
    "/api/v1/providers",
    "/api/v1/providers/1",
    "/api/v1/models",
    "/api/v1/models/1",
    "/api/v1/prompts",
    "/api/v1/prompts/1",
    "/api/v1/prompts/1/versions",
    "/api/v1/knowledge-bases",
    "/api/v1/knowledge-bases/1",
    "/api/v1/knowledge-bases/1/documents",
    "/api/v1/knowledge-bases/1/documents/1/segments",
    "/api/v1/knowledge-bases/1/segments",
    "/api/v1/tools",
    "/api/v1/tools/1",
    "/api/v1/agents",
    "/api/v1/agents/1",
    "/api/v1/agents/1/versions",
]


@pytest.mark.parametrize(
    "method,path,kwargs,permission",
    WRITE_CASES,
    ids=[f"{method} {path}" for method, path, _, _ in WRITE_CASES],
)
async def test_operator_forbidden_on_write_endpoints(api, method, path, kwargs, permission):
    """运营用户调用全部写接口 → HTTP 403 且提示缺失的权限码。"""
    client, ctx = api

    resp = await client.request(method, path, headers=ctx.headers("ops"), **kwargs)

    assert resp.status_code == 403, (
        f"{method} {path} 期望 403，实际 {resp.status_code}: {resp.text}"
    )
    body = resp.json()
    assert body["code"] == 403
    assert f"无权限：{permission}" in body["message"]
    assert body["data"] is None


@pytest.mark.parametrize("path", READONLY_PATHS)
async def test_operator_can_access_readonly_endpoints(api, path):
    """运营用户访问全部只读 GET 接口 → HTTP 200（允许业务错误码）。"""
    client, ctx = api

    resp = await client.get(path, headers=ctx.headers("ops"))

    assert resp.status_code == 200, (
        f"GET {path} 期望放行（HTTP 200），实际 {resp.status_code}: {resp.text}"
    )
    assert resp.json()["code"] != 401
    assert resp.json()["code"] != 403


@pytest.mark.parametrize(
    "path",
    ["/api/v1/users", "/api/v1/agents", "/api/v1/roles", "/api/v1/permissions"],
)
async def test_unauthenticated_write_is_401_not_403(api, path):
    """未登录访问受保护接口优先返回 401，而不是 403。"""
    client, _ = api
    resp = await client.post(path, json={"name": "x"})
    assert resp.status_code == 401
    assert resp.json()["code"] == 401


@pytest.mark.parametrize("path", ["/api/v1/users/me", "/api/v1/auth/me"])
async def test_logged_in_operator_can_read_own_profile(api, path):
    """登录态接口仅要求登录，operator 也能访问。"""
    client, ctx = api

    resp = await client.get(path, headers=ctx.headers("ops"))

    assert resp.status_code == 200, resp.text
    body = resp.json()
    assert body["code"] == 200
    assert body["data"]["username"] == "ops"
