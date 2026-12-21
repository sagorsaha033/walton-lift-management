from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import COOKIE_NAME, get_current_user
from app.core.config import settings
from app.core.security import create_access_token, hash_password, verify_password
from app.db.session import get_db
from app.models import User
from app.schemas.auth import LoginRequest, UserOut
from app.services.audit import log_action

router = APIRouter(prefix="/auth", tags=["Authentication"])

# Used so a wrong email takes as long as a wrong password.
_DUMMY_HASH = hash_password("not-a-real-password-just-for-timing")


def to_user_out(user: User) -> UserOut:
    return UserOut(
        id=user.id,
        employee_id=user.employee_id,
        full_name=user.full_name,
        email=user.email,
        role=user.role.name,
    )


@router.post("/login", response_model=UserOut)
def login(data: LoginRequest, response: Response, db: Session = Depends(get_db)):
    email = data.email.strip().lower()
    user = db.scalar(select(User).where(User.email == email))

    if user is None:
        verify_password(data.password, _DUMMY_HASH)
        password_ok = False
    else:
        password_ok = verify_password(data.password, user.password_hash)

    if user is None or not password_ok or not user.is_active:
        log_action(
            db,
            user_id=user.id if user else None,
            action="Login failed",
            module="Authentication",
            record_ref=email[:100],
        )
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    user.last_login_at = datetime.now(timezone.utc)
    log_action(
        db,
        user_id=user.id,
        action="Login",
        module="Authentication",
        record_ref=user.email,
    )
    db.commit()

    token = create_access_token(user.id)
    response.set_cookie(
        key=COOKIE_NAME,
        value=token,
        httponly=True,
        secure=settings.cookie_secure,
        samesite="lax",
        max_age=settings.access_token_minutes * 60,
        path="/",
    )
    return to_user_out(user)


@router.post("/logout")
def logout(response: Response):
    response.delete_cookie(key=COOKIE_NAME, path="/")
    return {"detail": "Logged out."}


@router.get("/me", response_model=UserOut)
def me(current_user: User = Depends(get_current_user)):
    return to_user_out(current_user)