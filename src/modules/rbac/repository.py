"""RBAC 授权的数据访问层。

RBAC 没有自有数据表，仓库以用户为聚合根，
从 ``user_roles`` -> ``role_permissions`` -> ``permissions`` 三张表
联查出用户的全部权限码。

本仓库是只读的：授权查询不应通过这里创建或删除任何实体，
因此不继承提供 CRUD 的 ``BaseRepository``。
"""

from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from src.modules.rbac.model import Permission, role_permissions, user_roles


class RBACRepository:
    """以用户为聚合根，提供授权判定所需的数据查询。"""

    def __init__(self, db: AsyncSession) -> None:
        """初始化仓库。

        Args:
            db: 异步数据库会话。
        """
        self.db = db

    async def get_permission_codes(self, user_id: int) -> set[str]:
        """查询用户当前拥有的全部权限码。

        直接以联表查询取回权限码，保证权限变更在下一次请求即生效，
        不依赖会话缓存中的 ``User.roles`` 快照。

        Args:
            user_id: 用户主键。

        Returns:
            去重后的权限码集合；用户无角色时为空集合。
        """
        stmt = (
            select(Permission.code)
            .join(
                role_permissions,
                role_permissions.c.permission_id == Permission.id,
            )
            .join(
                user_roles,
                user_roles.c.role_id == role_permissions.c.role_id,
            )
            .where(user_roles.c.user_id == user_id)
            .distinct()
        )
        result = await self.db.execute(stmt)
        return set(result.scalars().all())
