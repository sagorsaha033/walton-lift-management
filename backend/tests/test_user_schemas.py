import pytest
from pydantic import ValidationError

from app.schemas.user import PasswordReset, UserCreate, UserUpdate

VALID = {
    "employee_id": " WL-002 ",
    "full_name": "Test Manager",
    "email": "Test.Manager@Example.com",
    "role": "Manager",
    "password": "a-long-test-password",
}


def test_valid_user_is_cleaned():
    user = UserCreate(**VALID, phone="  ")
    assert user.employee_id == "WL-002"
    assert user.email == "test.manager@example.com"
    assert user.phone is None


def test_short_password_rejected():
    with pytest.raises(ValidationError):
        UserCreate(**{**VALID, "password": "short"})


def test_unknown_role_rejected():
    with pytest.raises(ValidationError):
        UserCreate(**{**VALID, "role": "Superuser"})


def test_bad_email_rejected():
    with pytest.raises(ValidationError):
        UserCreate(**{**VALID, "email": "not-an-email"})


def test_update_only_contains_sent_fields():
    update = UserUpdate(is_active=False)
    assert update.model_dump(exclude_unset=True) == {"is_active": False}


def test_reset_password_needs_12_characters():
    with pytest.raises(ValidationError):
        PasswordReset(new_password="tooshort")