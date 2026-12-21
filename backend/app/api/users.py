from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.permissions import require_roles
from app.core.roles import ADMIN, MANAGER
from app.core.security import hash_password
from app.db.session import get_db
from app.models import Role, User
from app.schemas.user import (
    PasswordReset,
    UserCreate,
    UserListItem,
    UserOption,
    UserUpdate,
)
from app.services.audit import log_action

router = APIRouter(prefix="/users", tags=["Users"])

MODULE = "Users"


def to_item(u: User) -> UserListItem:
    return UserListItem(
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


def get_role_or_400(db: Session, name: str) -> Role:
    role = db.scalar(select(Role).where(Role.name == name))
    if role is None:
        raise HTTPException(status_code=400, detail="Unknown role.")
    return role


def get_user_or_404(db: Session, user_id: int) -> User:
    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(status_code=404, detail="User not found.")
    return user


@router.get("", response_model=list[UserListItem])
def list_users(
    db: Session = Depends(get_db),
    _admin: User = Depends(require_roles(ADMIN)),
):
    users = db.scalars(select(User).order_by(User.full_name)).all()
    return [to_item(u) for u in users]


@router.get("/options", response_model=list[UserOption])
def user_options(
    db: Session = Depends(get_db),
    _user: User = Depends(require_roles(ADMIN, MANAGER)),
):
    """Active users, for 'assign to' dropdowns."""
    users = db.scalars(
        select(User).where(User.is_active.is_(True)).order_by(User.full_name)
    ).all()
    return [
        UserOption(id=u.id, full_name=u.full_name, employee_id=u.employee_id)
        for u in users
    ]


@router.post("", response_model=UserListItem, status_code=status.HTTP_201_CREATED)
def create_user(
    data: UserCreate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_roles(ADMIN)),
):
    if db.scalar(select(User).where(User.email == data.email)):
        raise HTTPException(status_code=409, detail="That email is already in use.")
    if db.scalar(select(User).where(User.employee_id == data.employee_id)):
        raise HTTPException(status_code=409, detail="That employee ID is already in use.")

    role = get_role_or_400(db, data.role)
    user = User(
        employee_id=data.employee_id,
        full_name=data.full_name,
        designation=data.designation,
        department=data.department,
        email=data.email,
        phone=data.phone,
        password_hash=hash_password(data.password),
        role_id=role.id,
        is_active=True,
    )
    db.add(user)
    log_action(
        db,
        user_id=admin.id,
        action="Create user",
        module=MODULE,
        record_ref=data.employee_id,
        details={"email": data.email, "role": data.role},
    )
    db.commit()
    db.refresh(user)
    return to_item(user)


@router.patch("/{user_id}", response_model=UserListItem)
def update_user(
    user_id: int,
    data: UserUpdate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_roles(ADMIN)),
):
    user = get_user_or_404(db, user_id)
    changes = data.model_dump(exclude_unset=True)

    # Protect the Admin from locking themselves out.
    if user.id == admin.id:
        if changes.get("is_active") is False:
            raise HTTPException(status_code=400, detail="You cannot deactivate your own account.")
        if "role" in changes and changes["role"] != ADMIN:
            raise HTTPException(status_code=400, detail="You cannot change your own role.")

    before = {
        "full_name": user.full_name,
        "designation": user.designation,
        "department": user.department,
        "email": user.email,
        "phone": user.phone,
        "role": user.role.name,
        "is_active": user.is_active,
    }

    if "email" in changes and changes["email"] is not None:
        other = db.scalar(
            select(User).where(User.email == changes["email"], User.id != user.id)
        )
        if other:
            raise HTTPException(status_code=409, detail="That email is already in use.")
        user.email = changes["email"]

    if "role" in changes and changes["role"] is not None:
        user.role_id = get_role_or_400(db, changes["role"]).id
    if changes.get("full_name"):
        user.full_name = changes["full_name"]
    if "designation" in changes:
        user.designation = changes["designation"]
    if "department" in changes:
        user.department = changes["department"]
    if "phone" in changes:
        user.phone = changes["phone"]
    if changes.get("is_active") is not None:
        user.is_active = changes["is_active"]

    # Record only the fields that really changed.
    required_fields = {"full_name", "email", "role", "is_active"}
    diff = {
        key: {"from": before[key], "to": value}
        for key, value in changes.items()
        if before.get(key) != value and not (key in required_fields and value is None)
    }
    if diff:
        if set(diff) == {"is_active"}:
            action = "Activate user" if diff["is_active"]["to"] else "Deactivate user"
        else:
            action = "Update user"
        log_action(
            db,
            user_id=admin.id,
            action=action,
            module=MODULE,
            record_ref=user.employee_id,
            details=diff,
        )

    db.commit()
    db.refresh(user)
    return to_item(user)


@router.post("/{user_id}/reset-password")
def reset_password(
    user_id: int,
    data: PasswordReset,
    db: Session = Depends(get_db),
    admin: User = Depends(require_roles(ADMIN)),
):
    user = get_user_or_404(db, user_id)
    user.password_hash = hash_password(data.new_password)
    log_action(
        db,
        user_id=admin.id,
        action="Reset password",
        module=MODULE,
        record_ref=user.employee_id,
    )
    db.commit()
    return {"detail": "Password updated."}