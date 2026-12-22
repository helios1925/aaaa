"""RBAC 权限存量同步脚本（幂等、只增不删）。

用于把已有数据库升级到 V3 权限码目录：

1. 补齐缺失的 47 个具体权限码（不删除任何既有权限，含旧通配权限）；
2. 内置 ``admin`` 角色补齐全部 47 项授权；
3. 内置 ``operator`` 角色补齐 11 项默认授权（历史名称保留）；
4. 不修改自定义角色与用户；
5. 可重复执行，结果一致且不产生重复行。

用法（在仓库根目录执行）::

    ./.venv/Scripts/python.exe scripts/sync_rbac_permissions.py

脚本复用 ``src.infra.database``，SQLite 与 MySQL 均可运行：先 ``select`` 判重，
再 ``insert`` 缺失行，避免依赖各数据库方言的 upsert 语法。
"""

import asyncio
import sys
from pathlib import Path

from sqlalchemy import insert as sa_insert
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

# 允许以 `python scripts/sync_rbac_permissions.py` 方式直接执行
ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from loguru import logger  # noqa: E402

import init_data  # noqa: E402
from src.infra.database import AsyncSessionLocal  # noqa: E402
from src.modules.permission.model import Permission  # noqa: E402
from src.modules.role.model import Role, role_permissions  # noqa: E402
from src.modules.user.model import User  # noqa: E402,F401  确保用户表元数据被加载

BUILTIN_ROLE_CODES = ("admin", "operator")


async def _sync_permissions(db: AsyncSession) -> dict[str, int]:
    """补齐缺失权限码，返回最新的 ``code -> id`` 映射。

    Args:
        db: 数据库会话。

    Returns:
        权限码到权限主键的映射，包含数据库中原有的全部权限。
    """
    rows = (await db.execute(select(Permission.code, Permission.id))).all()
    perm_id_map: dict[str, int] = {code: pid for code, pid in rows}

    created = 0
    for code, name, desc in init_data.PERM_DEFS:
        if code in perm_id_map:
            continue
        perm = Permission(code=code, name=name, description=desc or None)
        db.add(perm)
        await db.flush()
        perm_id_map[code] = perm.id
        created += 1

    logger.info(f"权限同步完成：新增 {created} 项，当前共 {len(perm_id_map)} 项")
    return perm_id_map


async def _sync_role_permissions(
    db: AsyncSession,
    role_code: str,
    wanted_codes: set[str],
    perm_id_map: dict[str, int],
) -> None:
    """为内置角色补齐缺失的权限授权（只增不删）。

    Args:
        db: 数据库会话。
        role_code: 内置角色编码，如 ``admin``。
        wanted_codes: 该角色应至少拥有的权限码集合。
        perm_id_map: 权限码到权限主键的映射。
    """
    role = (await db.execute(select(Role).where(Role.code == role_code))).scalar_one_or_none()
    if role is None:
        logger.warning(f"未找到内置角色 [{role_code}]，跳过其权限同步")
        return

    wanted_ids = {perm_id_map[code] for code in wanted_codes if code in perm_id_map}
    existing_rows = (
        await db.execute(
            select(role_permissions.c.permission_id).where(role_permissions.c.role_id == role.id)
        )
    ).all()
    existing_ids = {row[0] for row in existing_rows}

    missing_ids = sorted(wanted_ids - existing_ids)
    for permission_id in missing_ids:
        await db.execute(
            sa_insert(role_permissions).values(role_id=role.id, permission_id=permission_id)
        )

    logger.info(
        f"角色 [{role_code}] 同步完成：新增授权 {len(missing_ids)} 项，"
        f"当前授权 {len(existing_ids | wanted_ids)} 项"
    )


async def main() -> None:
    """执行权限码与内置角色授权的幂等同步。"""
    all_codes = {code for code, _, _ in init_data.PERM_DEFS}

    async with AsyncSessionLocal() as db:
        try:
            perm_id_map = await _sync_permissions(db)
            await _sync_role_permissions(db, "admin", all_codes, perm_id_map)
            await _sync_role_permissions(
                db, "operator", set(init_data.OPERATOR_READONLY_PERMS), perm_id_map
            )
            await db.commit()
        except Exception:
            await db.rollback()
            logger.exception("RBAC 权限同步失败，已回滚本次事务")
            raise

    logger.info("RBAC 权限同步全部完成（可重复执行）")


if __name__ == "__main__":
    asyncio.run(main())
