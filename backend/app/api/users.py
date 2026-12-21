from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.permissions import require_roles
from app.core.roles import ADMIN
from app.core.security import hash_password
from app.db.session import get_db
from app.models import Role, User
from app.schemas.user import PasswordReset, UserCreate, UserListItem, UserUpdate

router = APIRouter(prefix="/users", tags=["Users"])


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


@router.post("", response_model=UserListItem, status_code=status.HTTP_201_CREATED)
def create_user(
    data: UserCreate,
    db: Session = Depends(get_db),
    _admin: User = Depends(require_roles(ADMIN)),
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

    db.commit()
    db.refresh(user)
    return to_item(user)


@router.post("/{user_id}/reset-password")
def reset_password(
    user_id: int,
    data: PasswordReset,
    db: Session = Depends(get_db),
    _admin: User = Depends(require_roles(ADMIN)),
):
    user = get_user_or_404(db, user_id)
    user.password_hash = hash_password(data.new_password)
    db.commit()
    return {"detail": "Password updated."}