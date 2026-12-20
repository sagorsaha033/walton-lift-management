from fastapi import Depends, HTTPException, status

from app.api.deps import get_current_user
from app.models import User


def require_roles(*allowed_roles: str):
    """Use in a route: Depends(require_roles(ADMIN, MANAGER)).

    Not logged in gives 401. Logged in with the wrong role gives 403.
    """

    def checker(current_user: User = Depends(get_current_user)) -> User:
        if current_user.role.name not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have permission to do this.",
            )
        return current_user

    return checker