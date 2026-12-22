"""RBAC 授权领域的模型聚合与权限码值对象。

本包不新增数据表：用户、角色、权限三张实体表以及 ``user_roles``、
``role_permissions`` 两张关联表分别由 ``user``、``role``、``permission``
模块持有。RBAC 作为授权领域，在本模块聚合这些实体，并向其他模块提供
统一的导入入口，避免各处分散引用。

注意：重复声明同一批表的 ``Table`` 对象会导致 SQLAlchemy 映射冲突，
因此这里只做导入与再导出，不重新定义。
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Literal

from src.modules.permission.model import Permission
from src.modules.role.model import Role, role_permissions, user_roles
from src.modules.user.model import User

# 权限码格式为 <模块>:<动作>，例如 user:create
PERMISSION_CODE_SEPARATOR = ":"
WILDCARD_ACTION = "*"

# 授权命中的原因：超管豁免 / 精确码 / 模块通配码
MatchReason = Literal["superuser", "exact", "wildcard"]


@dataclass(frozen=True, slots=True)
class PermissionCode:
    """权限码值对象，负责解析 ``<模块>:<动作>`` 并推导模块通配码。

    Attributes:
        raw: 原始权限码，例如 ``agent:list``。
        module: 模块名，例如 ``agent``。
        action: 动作名，例如 ``list``。
    """

    raw: str
    module: str
    action: str

    def __post_init__(self) -> None:
        """校验模块名与动作名均非空。

        Raises:
            ValueError: 模块名或动作名为空时抛出。
        """
        if not self.module:
            raise ValueError(f"非法权限码，缺少模块名：{self.raw!r}")
        if not self.action:
            raise ValueError(f"非法权限码，缺少动作名：{self.raw!r}")

    @property
    def wildcard(self) -> str:
        """该权限码所属模块的通配码，例如 ``agent:list`` -> ``agent:*``。"""
        return f"{self.module}{PERMISSION_CODE_SEPARATOR}{WILDCARD_ACTION}"

    @classmethod
    def parse(cls, raw: str) -> PermissionCode:
        """解析权限码字符串。

        Args:
            raw: 形如 ``user:create`` 的权限码。

        Returns:
            解析后的权限码值对象。

        Raises:
            TypeError: 输入不是字符串。
            ValueError: 缺少分隔符，或模块/动作为空。
        """
        if not isinstance(raw, str):
            raise TypeError(f"非法权限码，必须为字符串：{raw!r}")
        if PERMISSION_CODE_SEPARATOR not in raw:
            raise ValueError(f"非法权限码，缺少分隔符：{raw!r}")

        module, action = raw.split(PERMISSION_CODE_SEPARATOR, 1)
        return cls(raw=raw, module=module, action=action)


__all__ = [
    "MatchReason",
    "Permission",
    "PermissionCode",
    "Role",
    "User",
    "role_permissions",
    "user_roles",
]
