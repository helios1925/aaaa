"""受保护路由的授权声明巡检。

PRD 15.2 要求“除白名单与仅登录接口外，不存在无权限码声明的接口”，
本文件用两条静态断言把这条规则固化下来，避免新增路由忘记挂依赖。
"""

from __future__ import annotations

import pytest
from fastapi.routing import APIRoute

from init_data import PERM_DEFS
from src.main import app

# 公开接口：无需登录
PUBLIC_PATHS = {
    "/api/v1/auth/login",
    "/api/v1/captcha",
}

# 仅需登录、不声明权限码的接口
LOGIN_ONLY_PATHS = {
    "/api/v1/auth/me",
    "/api/v1/users/me",
    "/api/v1/rbac/check",
}


def _declared_permission(route: APIRoute) -> str | None:
    """读取路由依赖上声明的权限码。

    Args:
        route: FastAPI 路由对象。

    Returns:
        权限码字符串；未声明时返回 ``None``。
    """
    for dependency in route.dependant.dependencies:
        code = getattr(dependency.call, "permission_code", None)
        if code:
            return str(code)
    return None


def _business_routes() -> list[APIRoute]:
    """枚举需要授权保护的业务路由。"""
    return [
        route
        for route in app.routes
        if isinstance(route, APIRoute)
        and route.path.startswith("/api/v1/")
        and route.path not in PUBLIC_PATHS
        and route.path not in LOGIN_ONLY_PATHS
    ]


def test_every_business_route_declares_a_permission_code() -> None:
    """白名单之外的每个 /api/v1 路由都必须声明权限码。"""
    missing = sorted(
        f"{','.join(sorted(route.methods))} {route.path}"
        for route in _business_routes()
        if _declared_permission(route) is None
    )

    assert missing == []


def test_declared_permission_codes_exist_in_catalog() -> None:
    """路由声明的权限码必须存在于种子权限目录中。"""
    catalog = {code for code, _name, _description in PERM_DEFS}
    unknown = {
        route.path: code
        for route in _business_routes()
        if (code := _declared_permission(route)) is not None and code not in catalog
    }

    assert unknown == {}


def test_every_catalog_permission_is_used_by_some_route() -> None:
    """46 个权限码必须至少落在一个业务路由上（PRD 15.2）。"""
    catalog = {code for code, _name, _description in PERM_DEFS}
    declared = {
        code
        for route in _business_routes()
        if (code := _declared_permission(route)) is not None
    }

    assert catalog - declared == set()


# 抽样核对读写动作与权限码的对应关系，防止把只读路由误挂成写权限码
ROUTE_PERMISSION_CASES = [
    ("GET", "/api/v1/agents", "agent:list"),
    ("GET", "/api/v1/agents/{agent_id}", "agent:read"),
    ("GET", "/api/v1/agents/{agent_id}/versions", "agent:read"),
    ("POST", "/api/v1/agents/{agent_id}/start", "agent:publish"),
    ("POST", "/api/v1/agents/{agent_id}/rollback", "agent:rollback"),
    ("GET", "/api/v1/providers", "provider:list"),
    ("POST", "/api/v1/providers/{provider_id}/test", "provider:test"),
    ("POST", "/api/v1/tools/{tool_id}/disable", "tool:update"),
    ("POST", "/api/v1/prompts/{prompt_id}/publish", "prompt:publish"),
    ("POST", "/api/v1/knowledge-bases/{kb_id}/documents", "knowledge:upload"),
    ("PUT", "/api/v1/knowledge-bases/{kb_id}/segments/{seg_id}", "knowledge:update"),
    ("PUT", "/api/v1/users/{user_id}/roles", "user:assign-role"),
    ("PUT", "/api/v1/roles/{role_id}/permissions", "role:assign-permission"),
]


@pytest.mark.parametrize(("method", "path", "expected"), ROUTE_PERMISSION_CASES)
def test_route_permission_mapping(method: str, path: str, expected: str) -> None:
    """抽样路由声明的权限码与 PRD 5.2 的映射一致。"""
    route = next(
        route
        for route in app.routes
        if isinstance(route, APIRoute)
        and route.path == path
        and method in route.methods
    )

    assert _declared_permission(route) == expected
