"""未认证访问与公开接口的鉴权语义测试。

覆盖：
- 无 token / 非法 token / 过期 token / 错误认证方案 / 禁用用户 → HTTP 401；
- 响应体固定为 ``{code: 401, message, data: null}``；
- 公开接口（验证码）无需登录即可访问。
"""

from __future__ import annotations

import pytest

PROTECTED_ENDPOINTS = [
    pytest.param("/api/v1/users", id="users-list"),
    pytest.param("/api/v1/auth/me", id="auth-me"),
    pytest.param("/api/v1/users/me", id="users-me"),
]

TOKEN_KINDS = ["missing", "invalid", "expired", "wrong_scheme", "disabled"]


def _headers_for(kind: str, ctx) -> dict[str, str]:
    if kind == "missing":
        return {}
    if kind == "invalid":
        return {"Authorization": "Bearer this-is-not-a-jwt"}
    if kind == "expired":
        return {"Authorization": f"Bearer {ctx.expired_token}"}
    if kind == "wrong_scheme":
        return {"Authorization": f"Basic {ctx.tokens['admin']}"}
    if kind == "disabled":
        # 禁用用户没有可用令牌（tokens 只包含启用用户），这里手工签发
        from test.rbac.conftest import make_token

        return {"Authorization": f"Bearer {make_token(ctx.ids['disabled'], 'disabled')}"}
    raise AssertionError(f"unknown token kind: {kind}")


@pytest.mark.parametrize("path", PROTECTED_ENDPOINTS)
@pytest.mark.parametrize("token_kind", TOKEN_KINDS)
async def test_protected_endpoint_rejects_unauthenticated(api, path, token_kind):
    """受保护接口在凭证缺失/非法/过期/方案错误/账号禁用时返回 401。"""
    client, ctx = api

    resp = await client.get(path, headers=_headers_for(token_kind, ctx))

    assert resp.status_code == 401, f"{path} 期望 401，实际 {resp.status_code}: {resp.text}"
    body = resp.json()
    assert body["code"] == 401
    assert body["message"]
    assert body["data"] is None


async def test_disabled_user_message(api):
    """禁用用户登录态校验给出明确提示。"""
    client, ctx = api
    resp = await client.get(
        "/api/v1/auth/me", headers=_headers_for("disabled", ctx)
    )

    assert resp.status_code == 401
    assert resp.json()["message"] == "账号已被禁用"


async def test_captcha_is_public(api):
    """GET /api/v1/captcha 无需 token 即可访问。"""
    client, _ = api

    resp = await client.get("/api/v1/captcha")

    assert resp.status_code == 200, resp.text
    body = resp.json()
    assert body["code"] == 200
    assert body["data"]["key"]
    assert body["data"]["image"].startswith("data:image/png;base64,")


async def test_health_is_public(api):
    """健康检查接口无需 token。"""
    client, _ = api
    resp = await client.get("/health")
    assert resp.status_code == 200
    assert resp.json() == {"status": "ok"}
