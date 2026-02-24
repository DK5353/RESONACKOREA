from fastapi import Depends, HTTPException, status

from app.core.security import get_current_user
from app.models.models import Role, User


def require_role(*allowed_roles: str):
    """특정 역할만 접근 허용하는 Dependency"""

    async def _check(current_user: User = Depends(get_current_user)):
        if current_user.role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="접근 권한이 없습니다",
            )
        return current_user

    return _check


def require_department(*allowed_departments: str):
    """특정 부서만 접근 허용하는 Dependency"""

    async def _check(current_user: User = Depends(get_current_user)):
        if current_user.department not in allowed_departments:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="해당 부서만 접근 가능합니다",
            )
        return current_user

    return _check


# Convenience shortcuts
require_admin = require_role(Role.ADMIN.value)
require_manager_or_admin = require_role(Role.ADMIN.value, Role.MANAGER.value)
