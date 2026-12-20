from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.permissions import require_roles
from app.core.roles import ADMIN
from app.db.session import get_db
from app.models import User
from app.schemas.user import UserListItem

router = APIRouter(prefix="/users", tags=["Users"])


@router.get("", response_model=list[UserListItem])
def list_users(
    db: Session = Depends(get_db),
    _admin: User = Depends(require_roles(ADMIN)),
):
    users = db.scalars(select(User).order_by(User.full_name)).all()
    return [
        UserListItem(
            id=u.id,
            employee_id=u.employee_id,
            full_name=u.full_name,
            designation=u.designation,
            department=u.department,
            email=u.email,
            phone=u.phone,
            role=u.role.name,
            is_active=u.is_active,
            last_login_at=u.last_login_at,
        )
        for u in users
    ]