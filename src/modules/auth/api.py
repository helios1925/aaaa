from src.modules.auth.service import AuthService
from src.infra.redis_cache import get_redis_client
from redis.asyncio.client import Redis
from src.infra.database import get_db
from sqlalchemy.ext.asyncio import AsyncSession
from fastapi import APIRouter, Depends
from src.modules.auth.schema import LoginRequest, MeResponse, TokenResponse
from src.modules.user.model import User
from src.core.deps import get_current_user
from src.core.base_schema import ResponseSchema



router = APIRouter(prefix="/auth", tags=["Auth"])

# 依赖注入 AuthService
def get_auth_service(db: AsyncSession = Depends(get_db),
        redis: Redis = Depends(get_redis_client)) -> AuthService:
    return AuthService(db,redis)

@router.post("/login", response_model=ResponseSchema[TokenResponse], summary="用户登录")
async def login(
    data: LoginRequest,
    svc: AuthService = Depends(get_auth_service),
):
    resp =  await svc.login(data)
    return ResponseSchema(data=resp)


@router.get("/me", response_model=ResponseSchema[MeResponse], summary="获取当前登录用户信息")
async def get_me(
    current_user: User = Depends(get_current_user),
    svc: AuthService = Depends(get_auth_service),
):
    """返回当前登录用户的信息、角色与有效权限码（仅需登录，无需权限码）。"""
    resp = await svc.get_me(current_user)
    return ResponseSchema(data=resp)

