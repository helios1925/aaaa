"""RBACService 与 PermissionCode 的纯函数单元测试。

这些用例不依赖数据库与 HTTP，只验证授权判定的领域规则：
超管豁免、精确码、模块通配、多角色并集，以及非法权限码的解析。
"""

from __future__ import annotations

import pytest

from src.core.exceptions import ForbiddenException
from src.modules.permission.model import Permission
from src.modules.rbac.model import PermissionCode
from src.modules.rbac.service import RBACService
from src.modules.role.model import Role
from src.modules.user.model import User


def make_user(
    *,
    is_superuser: bool = False,
    role_codes: tuple[set[str], ...] = (),
) -> User:
    """构造一个内存中的用户实体，角色与权限均未持久化。

    Args:
        is_superuser: 是否为超级管理员。
        role_codes: 每个角色持有的权限码集合，长度即角色数量。

    Returns:
        带角色与权限的 ``User`` 实例。
    """
    roles = [
        Role(
            code=f"role-{index}",
            name=f"角色{index}",
            permissions=[
                Permission(code=code, name=code) for code in sorted(codes)
            ],
        )
        for index, codes in enumerate(role_codes, start=1)
    ]
    return User(
        username="tester",
        email="tester@example.com",
        hashed_password="x",
        is_active=True,
        is_superuser=is_superuser,
        roles=roles,
    )


def test_effective_codes_is_union_of_roles() -> None:
    """多角色权限取并集并去重。"""
    user = make_user(role_codes=({"agent:list", "agent:read"}, {"agent:list", "tool:list"}))

    assert RBACService.effective_codes(user) == {"agent:list", "agent:read", "tool:list"}


def test_superuser_is_allowed_without_any_permission() -> None:
    """超管无需任何权限码即可通过校验。"""
    user = make_user(is_superuser=True)

    assert RBACService.can(user, "agent:delete") == "superuser"


def test_exact_code_is_allowed() -> None:
    """持有精确权限码时放行。"""
    user = make_user(role_codes=({"agent:create"},))

    assert RBACService.can(user, "agent:create") == "exact"


def test_module_wildcard_is_allowed() -> None:
    """持有模块通配码时放行同模块下的任意动作。"""
    user = make_user(role_codes=({"agent:*"},))

    assert RBACService.can(user, "agent:delete") == "wildcard"


def test_wildcard_does_not_leak_across_modules() -> None:
    """模块通配码不影响其他模块。"""
    user = make_user(role_codes=({"agent:*"},))

    assert RBACService.can(user, "tool:list") is None


def test_user_without_roles_is_denied() -> None:
    """无角色用户不具备任何权限码。"""
    user = make_user()

    assert RBACService.effective_codes(user) == set()
    assert RBACService.can(user, "agent:list") is None


def test_ensure_returns_user_when_allowed() -> None:
    """ensure 在放行时返回原用户对象。"""
    user = make_user(role_codes=({"agent:list"},))

    assert RBACService.ensure(user, "agent:list") is user


def test_ensure_raises_forbidden_with_code_in_message() -> None:
    """ensure 在拒绝时抛 403 异常，且消息包含所需权限码。"""
    user = make_user(role_codes=({"agent:list"},))

    with pytest.raises(ForbiddenException) as exc_info:
        RBACService.ensure(user, "agent:create")

    assert "agent:create" in exc_info.value.message
    assert exc_info.value.http_status == 403


@pytest.mark.parametrize(
    ("raw", "module", "wildcard"),
    [
        ("user:create", "user", "user:*"),
        ("agent:rollback", "agent", "agent:*"),
        ("knowledge:upload", "knowledge", "knowledge:*"),
    ],
)
def test_permission_code_parses_module_and_wildcard(
    raw: str, module: str, wildcard: str
) -> None:
    """权限码可解析出模块名与对应的通配码。"""
    code = PermissionCode.parse(raw)

    assert code.raw == raw
    assert code.module == module
    assert code.wildcard == wildcard


@pytest.mark.parametrize("raw", ["", "agent", ":list", "agent:"])
def test_permission_code_rejects_malformed_input(raw: str) -> None:
    """缺少模块或动作的权限码视为非法。"""
    with pytest.raises(ValueError):
        PermissionCode.parse(raw)
