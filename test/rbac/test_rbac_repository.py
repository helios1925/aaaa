"""RBACRepository 的数据访问测试。

验证联表查询取回的权限码与种子数据一致，以及权限回收后无需重新登录
即可在下次查询中生效（权限不缓存于令牌或会话快照）。
"""

from __future__ import annotations

from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession

from init_data import OPERATOR_READONLY_PERMS, PERM_DEFS
from src.modules.permission.model import Permission
from src.modules.rbac.repository import RBACRepository
from src.modules.role.model import role_permissions

ADMIN_USER_ID = 1
OPERATOR_USER_ID = 2
NOROLE_USER_ID = 3
WILDCARD_USER_ID = 4
OPERATOR_ROLE_ID = 2


async def test_admin_has_every_seeded_permission(db_session: AsyncSession) -> None:
    """admin 角色持有全部权限码。"""
    repository = RBACRepository(db_session)

    codes = await repository.get_permission_codes(ADMIN_USER_ID)

    assert codes == {code for code, _name, _description in PERM_DEFS}


async def test_operator_has_readonly_permissions(db_session: AsyncSession) -> None:
    """operator 角色只持有只读权限码。"""
    repository = RBACRepository(db_session)

    codes = await repository.get_permission_codes(OPERATOR_USER_ID)

    assert codes == OPERATOR_READONLY_PERMS


async def test_user_without_roles_has_no_permission(db_session: AsyncSession) -> None:
    """无角色用户返回空集合，而不是报错。"""
    repository = RBACRepository(db_session)

    assert await repository.get_permission_codes(NOROLE_USER_ID) == set()


async def test_wildcard_permission_is_returned_as_is(db_session: AsyncSession) -> None:
    """通配权限码按原始字符串返回，由服务层负责匹配。"""
    repository = RBACRepository(db_session)

    assert await repository.get_permission_codes(WILDCARD_USER_ID) == {"agent:*"}


async def test_revoked_permission_takes_effect_immediately(
    db_session: AsyncSession,
) -> None:
    """回收权限后，下一次查询立即不再返回该权限码。"""
    repository = RBACRepository(db_session)
    agent_list = await db_session.execute(
        select(Permission).where(Permission.code == "agent:list")
    )
    permission_id = agent_list.scalar_one().id

    assert "agent:list" in await repository.get_permission_codes(OPERATOR_USER_ID)

    await db_session.execute(
        delete(role_permissions).where(
            role_permissions.c.role_id == OPERATOR_ROLE_ID,
            role_permissions.c.permission_id == permission_id,
        )
    )
    await db_session.commit()

    assert "agent:list" not in await repository.get_permission_codes(OPERATOR_USER_ID)
