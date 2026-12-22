"""智能助手的 HTTP 接口。

两个接口都要求登录且具备 ``assistant:chat`` 权限：
- ``GET /assistant/models`` 列出可用模型（字段精简，不含供应商与密钥）；
- ``POST /assistant/chat`` 执行一次非流式对话。
"""

from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from src.core.base_schema import ResponseSchema
from src.core.deps import require_permission
from src.infra.database import get_db
from src.modules.assistant.schema import AssistantModelRead, ChatRequest, ChatResult
from src.modules.assistant.service import AssistantService
from src.modules.user.model import User

router = APIRouter(prefix="/assistant", tags=["智能助手"])


def get_assistant_service(db: AsyncSession = Depends(get_db)) -> AssistantService:
    """构造助手服务实例。

    Args:
        db: 由依赖注入提供的数据库会话。

    Returns:
        绑定当前会话的 :class:`AssistantService`。
    """
    return AssistantService(db)


@router.get(
    "/models",
    response_model=ResponseSchema[list[AssistantModelRead]],
    summary="获取可用模型",
)
async def list_models(
    service: AssistantService = Depends(get_assistant_service),
    _user: User = Depends(require_permission("assistant:chat")),
) -> ResponseSchema[list[AssistantModelRead]]:
    """列出可供助手选择的模型。

    Args:
        service: 助手服务。
        _user: 当前登录用户（权限依赖提供）。

    Returns:
        统一响应结构，``data`` 为可用模型列表。
    """
    return ResponseSchema(data=await service.list_models())


@router.post(
    "/chat",
    response_model=ResponseSchema[ChatResult],
    summary="发送对话",
)
async def chat(
    data: ChatRequest,
    service: AssistantService = Depends(get_assistant_service),
    _user: User = Depends(require_permission("assistant:chat")),
) -> ResponseSchema[ChatResult]:
    """执行一次对话并返回模型回答。

    Args:
        data: 对话请求。
        service: 助手服务。
        _user: 当前登录用户（权限依赖提供）。

    Returns:
        统一响应结构，``data`` 为回答与用量信息。
    """
    return ResponseSchema(data=await service.chat(data))
