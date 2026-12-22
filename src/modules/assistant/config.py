"""智能助手模块的配置。

助手是可选能力，兜底调用配置（``.env`` 中的 ``OPENAI_*``）放在模块内，
不并入 ``core/config.py``，避免与其他模块的数据库/缓存配置耦合。
"""

from functools import lru_cache

from pydantic_settings import BaseSettings


class AssistantSettings(BaseSettings):
    """助手兜底调用配置。

    Attributes:
        OPENAI_API_KEY: 兜底调用的密钥；为空表示未配置。
        OPENAI_BASE_URL: 兜底接口地址；为空时使用 OpenAI SDK 默认地址。
        OPENAI_MODEL: 兜底模型标识；与密钥同时非空才生效。
    """

    OPENAI_API_KEY: str = ""
    OPENAI_BASE_URL: str = ""
    OPENAI_MODEL: str = ""

    # extra="ignore"：.env 中还包含数据库/缓存等其它模块的键，
    # 本模块只取 OPENAI_*，不能因未知键而加载失败。
    model_config = {
        "env_file": ".env",
        "env_file_encoding": "utf-8",
        "extra": "ignore",
    }


@lru_cache
def get_assistant_settings() -> AssistantSettings:
    """返回助手配置单例。

    Returns:
        进程内缓存的 :class:`AssistantSettings`。
    """
    return AssistantSettings()
