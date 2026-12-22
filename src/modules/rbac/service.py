"""RBAC 授权判定服务。

本服务承载授权领域规则，不涉及 HTTP 细节：

- 有效权限 = 用户全部角色权限码的并集；
- 超管（``is_superuser``）豁免任何权限码校验；
- 精确码匹配优先，其次匹配 ``<模块>:*`` 通配码；
- 默认拒绝。

HTTP 层与业务模块通过 ``src.core.deps.require_permission`` 复用本服务。
"""

from __future__ import annotations

from sqlalchemy.ext.asyncio import AsyncSession

from src.core.exceptions import ForbiddenException
from src.modules.rbac.model import MatchReason, PermissionCode, User
from src.modules.rbac.repository import RBACRepository
from src.modules.rbac.schema import PermissionCheckResult


class RBACService:
    """权限判定服务。

    纯判定方法基于已加载角色与权限的 ``User`` 实体做内存计算
    （``User.roles`` 与 ``Role.permissions`` 均为 ``lazy="selectin"``，
    不会产生额外的 N+1 查询）；``check`` 则强制回库读取最新权限，
    用于对外暴露的权限自检接口。
    """

    def __init__(self, db: AsyncSession) -> None:
        """初始化服务。

        Args:
            db: 异步数据库会话。
        """
        self.repository = RBACRepository(db)

    @staticmethod
    def effective_codes(user: User) -> set[str]:
        """汇总用户全部角色的权限码。

        Args:
            user: 已加载角色与权限的用户实体。

        Returns:
            去重后的权限码集合；无角色时为空集合。
        """
        return {permission.code for role in user.roles for permission in role.permissions}

    @staticmethod
    def match(codes: set[str], code: str) -> MatchReason | None:
        """在一组权限码中匹配目标权限码。

        Args:
            codes: 用户当前拥有的权限码集合。
            code: 待校验的权限码，格式为 ``<模块>:<动作>``。

        Returns:
            命中 ``exact`` 或 ``wildcard``；未命中返回 ``None``。
        """
        required = PermissionCode.parse(code)
        if required.raw in codes:
            return "exact"
        if required.wildcard in codes:
            return "wildcard"
        return None

    @staticmethod
    def can(user: User, code: str) -> MatchReason | None:
        """判断用户是否具备指定权限码（不访问数据库）。

        Args:
            user: 当前登录用户。
            code: 待校验的权限码，格式为 ``<模块>:<动作>``。

        Returns:
            命中原因 ``superuser`` / ``exact`` / ``wildcard``；
            未命中时返回 ``None``。
        """
        if user.is_superuser:
            return "superuser"
        return RBACService.match(RBACService.effective_codes(user), code)

    @staticmethod
    def ensure(user: User, code: str) -> User:
        """校验权限码，未通过时抛出 403 异常。

        Args:
            user: 当前登录用户。
            code: 待校验的权限码。

        Returns:
            校验通过时返回原用户对象，便于在依赖注入中直接使用。

        Raises:
            ForbiddenException: 用户既非超管，也不具备精确码或通配码。
        """
        if RBACService.can(user, code) is None:
            raise ForbiddenException(f"无权限：{code}")
        return user

    async def check(self, user: User, code: str) -> PermissionCheckResult:
        """回库读取用户权限并给出判定结果。

        Args:
            user: 当前登录用户。
            code: 待校验的权限码。

        Returns:
            包含是否放行与命中原因的判定结果。
        """
        if user.is_superuser:
            return PermissionCheckResult(
                code=code,
                allowed=True,
                is_superuser=True,
                matched_by="superuser",
            )

        codes = await self.repository.get_permission_codes(user.id)
        matched = RBACService.match(codes, code)
        return PermissionCheckResult(
            code=code,
            allowed=matched is not None,
            is_superuser=False,
            matched_by=matched,
        )
