"""RBAC 授权的 Pydantic 请求/响应模型。"""

from __future__ import annotations

from pydantic import BaseModel, Field

from src.modules.rbac.model import MatchReason

# 权限码格式：<模块>:<动作>，全小写；动作可以是具体动作，也可以是通配符 *
PERMISSION_CODE_PATTERN = r"^[a-z][a-z0-9_-]*:(?:[a-z][a-z0-9_-]*|\*)$"


class PermissionCheckRequest(BaseModel):
    """权限自检请求。

    Attributes:
        code: 待校验的权限码，例如 ``agent:create``。
    """

    code: str = Field(
        min_length=3,
        max_length=100,
        pattern=PERMISSION_CODE_PATTERN,
        description="权限码，格式为 <模块>:<动作>",
        examples=["agent:create"],
    )


class PermissionCheckResult(BaseModel):
    """权限自检结果。

    Attributes:
        code: 被校验的权限码。
        allowed: 是否具备该权限。
        is_superuser: 当前用户是否为超级管理员。
        matched_by: 命中原因；未命中时为 ``None``。
    """

    code: str
    allowed: bool
    is_superuser: bool
    matched_by: MatchReason | None = None
