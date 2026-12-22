"""RBAC 授权领域包。

授权判定的领域规则集中在 :class:`src.modules.rbac.service.RBACService`；
HTTP 层通过 :mod:`src.modules.rbac.api` 暴露权限自检接口，
业务模块则通过 ``src.core.deps.require_permission`` 复用同一套判定。
"""
