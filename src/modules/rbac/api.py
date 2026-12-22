"""RBAC 授权的 HTTP 接口。

仅提供权限自检接口：让前端或调用方在不拉取 ``/auth/me`` 的情况下，
确认当前登录用户是否具备某个权限码。该接口只要求登录，不声明权限码。
"""

from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from src.core.base_schema import ResponseSchema
from src.core.deps import get_current_user
from src.infra.database import get_db
from src.modules.rbac.schema import PermissionCheckRequest, PermissionCheckResult
from src.modules.rbac.service import RBACService
from src.modules.user.model import User

router = APIRouter(prefix="/rbac", tags=["RBAC 授权"])


def get_rbac_service(db: AsyncSession = Depends(get_db)) -> RBACService:
    """构造 RBAC 服务实例。

    Args:
        db: 由依赖注入提供的数据库会话。

    Returns:
        绑定当前会话的 :class:`RBACService`。
    """
    return RBACService(db)


@router.post(
    "/check",
    response_model=ResponseSchema[PermissionCheckResult],
    summary="校验当前用户的权限码",
)
async def check_permission(
    data: PermissionCheckRequest,
    service: RBACService = Depends(get_rbac_service),
    user: User = Depends(get_current_user),
) -> ResponseSchema[PermissionCheckResult]:
    """回库读取当前用户权限并校验指定权限码。

    Args:
        data: 待校验的权限码。
        service: RBAC 服务。
        user: 当前登录用户（由认证依赖提供）。

    Returns:
        统一响应结构，``data`` 为判定结果。
    """
    result = await service.check(user, data.code)
    return ResponseSchema(data=result)
