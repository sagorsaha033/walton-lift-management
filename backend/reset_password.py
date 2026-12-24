"""Resets one user's password. Run: python reset_password.py"""
from getpass import getpass

from sqlalchemy import select

from app.core.security import hash_password
from app.db.session import SessionLocal
from app.models import User


def main() -> None:
    email = input("User email: ").strip().lower()
    password = getpass("New password (min 12 characters): ")
    confirm = getpass("Repeat the password: ")
    if len(password) < 12 or password != confirm:
        print("Password too short or not matching. Nothing was changed.")
        return
    db = SessionLocal()
    try:
        user = db.scalar(select(User).where(User.email == email))
        if not user:
            print("No user with that email.")
            return
        user.password_hash = hash_password(password)
        db.commit()
        print("Password updated.")
    finally:
        db.close()


if __name__ == "__main__":
    main()