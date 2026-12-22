"""FastAPI 通用依赖。

认证（登录态）在本模块完成；授权判定已迁入
:mod:`src.modules.rbac.service`，本模块的 ``require_permission`` 只是
FastAPI 依赖形式的薄适配层。
"""

from collections.abc import Awaitable, Callable

from fastapi import Depends
from fastapi.params import Query
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.ext.asyncio import AsyncSession

from src.core.exceptions import UnauthorizedException
from src.infra.database import get_db
from src.modules.rbac.model import PermissionCode
from src.modules.rbac.service import RBACService
from src.modules.user.model import User
from src.utils.jwt_utils import oauth2_scheme, verify_jwt  # noqa: F401  保留 oauth2_scheme 导出以兼容旧引用

# auto_error=False：凭证缺失时交由依赖自身抛出统一的 401 业务异常，
# 避免 FastAPI 返回 {"detail": "Not authenticated"} 的默认结构。
bearer_scheme = HTTPBearer(auto_error=False, description="Bearer access token")


async def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: AsyncSession = Depends(get_db),
) -> User:
    """解析 Authorization 头中的 JWT，返回当前登录用户。

    Args:
        credentials: HTTP Bearer 凭证（缺失时为 ``None``）。
        db: 数据库会话。

    Returns:
        当前登录且处于启用状态的用户。

    Raises:
        UnauthorizedException: 凭证缺失、令牌非法/过期、用户不存在或账号被禁用。
    """
    if credentials is None or not credentials.credentials:
        raise UnauthorizedException("未登录或缺少访问令牌")

    try:
        payload = verify_jwt(credentials.credentials)
        user_id = int(payload.get("sub"))
    except Exception as exc:  # 过期、签名错误、sub 非法等统一按未认证处理
        raise UnauthorizedException("未登录或 token 已失效") from exc

    user = await db.get(User, user_id)
    if not user:
        raise UnauthorizedException("用户不存在")
    if not user.is_active:
        raise UnauthorizedException("账号已被禁用")

    return user


def require_permission(code: str) -> Callable[..., Awaitable[User]]:
    """构造一个校验指定权限码的 FastAPI 依赖。

    判定逻辑（超管豁免、精确码、``<模块>:*`` 通配码、默认拒绝）由
    :meth:`src.modules.rbac.service.RBACService.ensure` 统一实现，
    本函数只负责把它包装成依赖。

    Args:
        code: 接口所需权限码，格式为 ``<模块>:<动作>``，如 ``user:create``。

    Returns:
        依赖函数：校验通过时返回当前登录用户，否则抛出 ``ForbiddenException``。

    Raises:
        ValueError: 权限码格式非法时在路由注册阶段即抛出，避免运行期才暴露配置缺陷。
    """
    # 在构造期解析一次：非法权限码（如缺少冒号）会让应用启动失败，而不是请求时 500。
    PermissionCode.parse(code)

    async def permission_checker(
        user: User = Depends(get_current_user),
    ) -> User:
        """校验当前用户是否具备所需权限码。

        Args:
            user: 当前登录用户。

        Returns:
            校验通过的当前登录用户。

        Raises:
            ForbiddenException: 用户既非超管，也不具备精确或通配权限码。
        """
        return RBACService.ensure(user, code)

    # 暴露权限码，供路由巡检测试与运维排查读取
    permission_checker.permission_code = code  # type: ignore[attr-defined]

    return permission_checker


# api/v1/users?page=1&page_size=10&keyword=张三
# select * from users where name like '%张三%' limit 20,10
class PageParams:
    """通用分页参数，通过 Depends 注入到接口中"""

    def __init__(
        self,
        page: int = Query(1, ge=1, description="页码，从1开始"),
        page_size: int = Query(10, ge=1, le=100, description="每页条数"),
        keyword: str | None = Query(None, description="搜索关键词"),
    ):
        self.page = page
        self.page_size = page_size
        self.keyword = keyword

    # 动态计算 offset 值，用于 SQL 查询中的 LIMIT 子句
    @property
    def offset(self) -> int:
        """计算 SQL OFFSET"""
        return (self.page - 1) * self.page_size
