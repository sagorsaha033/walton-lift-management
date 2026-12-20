"""Creates the three roles and the first Admin account.

Run from the backend folder:  python create_admin.py
Safe to run again: it never creates duplicates.
"""
from getpass import getpass

from sqlalchemy import select

from app.core.roles import ADMIN, ROLE_DESCRIPTIONS
from app.core.security import hash_password
from app.db.session import SessionLocal
from app.models import Role, User


def main() -> None:
    db = SessionLocal()
    try:
        # 1. Make sure the three roles exist.
        for name, description in ROLE_DESCRIPTIONS.items():
            exists = db.scalar(select(Role).where(Role.name == name))
            if not exists:
                db.add(Role(name=name, description=description))
        db.commit()
        print("Roles are ready: Admin, Manager, Employee.")

        # 2. Stop if an Admin already exists.
        admin_role = db.scalar(select(Role).where(Role.name == ADMIN))
        existing = db.scalar(select(User).where(User.role_id == admin_role.id))
        if existing:
            print(f"An Admin already exists ({existing.email}). Nothing more to do.")
            return

        # 3. Ask for the Admin details.
        print("\nCreate the first Admin account.")
        full_name = input("Full name: ").strip()
        email = input("Email: ").strip().lower()
        employee_id = input("Employee ID (for example WL-001): ").strip()
        password = getpass("Password (min 12 characters, hidden while typing): ")
        confirm = getpass("Repeat the password: ")

        if not full_name or not email or not employee_id:
            print("Name, email and employee ID are required. Nothing was saved.")
            return
        if len(password) < 12:
            print("Password must be at least 12 characters. Nothing was saved.")
            return
        if password != confirm:
            print("The passwords do not match. Nothing was saved.")
            return

        db.add(
            User(
                employee_id=employee_id,
                full_name=full_name,
                email=email,
                password_hash=hash_password(password),
                role_id=admin_role.id,
                designation="System Administrator",
                is_active=True,
            )
        )
        db.commit()
        print(f"\nAdmin account created for {email}.")
    finally:
        db.close()


if __name__ == "__main__":
    main()