from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from loguru import logger

# 定义常用的错误码，错误消息
ERROR_CODE_400 = 400
ERROR_MSG_400 = "请求参数错误"

ERROR_CODE_404 = 404
ERROR_MSG_404 = "资源不存在"

ERROR_CODE_500 = 500
ERROR_MSG_500 = "服务器内部错误"

ERR_PERM_NOT_FOUND = 40003
ERR_PERM_NOT_FOUND_MSG = "权限不存在"


class BizException(Exception):
    """业务异常。

    Attributes:
        code: 业务错误码，写入响应体的 ``code`` 字段。
        message: 错误提示信息，写入响应体的 ``message`` 字段。
        http_status: HTTP 状态码；为 ``None`` 时沿用历史上的 HTTP 200 语义。
    """

    def __init__(
        self,
        code: int = 400,
        message: str = "业务异常",
        http_status: int | None = None,
    ):
        super().__init__(message)
        self.code = code
        self.message = message
        self.http_status = http_status


class UnauthorizedException(BizException):
    """未认证异常：缺少凭证、凭证失效或账号不可用（HTTP 401）。"""

    def __init__(self, message: str = "未登录或 token 已失效"):
        super().__init__(code=401, message=message, http_status=401)


class ForbiddenException(BizException):
    """无权限异常：已登录但缺少访问该资源所需的权限码（HTTP 403）。"""

    def __init__(self, message: str = "无权限"):
        super().__init__(code=403, message=message, http_status=403)


def register_exception_handlers(app: FastAPI) -> None:

    @app.exception_handler(BizException)
    async def biz_exception_handler(request: Request, exc: BizException):
        """业务异常处理器：响应体结构固定为 {code, message, data}。"""
        return JSONResponse(
            status_code=exc.http_status or 200,
            content={"code": exc.code, "message": exc.message, "data": None},
        )

    @app.exception_handler(Exception)
    async def global_exception_handler(request: Request, exc: Exception):
        logger.exception(f"Unhandled exception: {exc}")
        return JSONResponse(
            status_code=500,
            content={"code": 500, "message": "服务器内部错误", "data": None},
        )