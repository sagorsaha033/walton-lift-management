from datetime import datetime
from typing import Literal

from pydantic import BaseModel, EmailStr, Field, field_validator

RoleName = Literal["Admin", "Manager", "Employee"]


def _clean(value):
    """Trims spaces. Empty text becomes None."""
    if isinstance(value, str):
        value = value.strip()
        return value or None
    return value


class UserListItem(BaseModel):
    id: int
    employee_id: str
    full_name: str
    designation: str | None
    department: str | None
    email: str
    phone: str | None
    role: str
    is_active: bool
    last_login_at: datetime | None


class UserCreate(BaseModel):
    employee_id: str = Field(min_length=1, max_length=30)
    full_name: str = Field(min_length=1, max_length=120)
    designation: str | None = Field(default=None, max_length=100)
    department: str | None = Field(default=None, max_length=100)
    email: EmailStr
    phone: str | None = Field(default=None, max_length=30)
    role: RoleName
    password: str = Field(min_length=12, max_length=128)

    @field_validator("employee_id", "full_name", mode="before")
    @classmethod
    def strip_required(cls, v):
        return v.strip() if isinstance(v, str) else v

    @field_validator("designation", "department", "phone", mode="before")
    @classmethod
    def clean_optional(cls, v):
        return _clean(v)

    @field_validator("email")
    @classmethod
    def lower_email(cls, v):
        return v.lower()


class UserUpdate(BaseModel):
    """Every field is optional. Only the fields you send are changed."""

    full_name: str | None = Field(default=None, min_length=1, max_length=120)
    designation: str | None = Field(default=None, max_length=100)
    department: str | None = Field(default=None, max_length=100)
    email: EmailStr | None = None
    phone: str | None = Field(default=None, max_length=30)
    role: RoleName | None = None
    is_active: bool | None = None

    @field_validator("full_name", "designation", "department", "phone", mode="before")
    @classmethod
    def clean_text(cls, v):
        return _clean(v)

    @field_validator("email")
    @classmethod
    def lower_email(cls, v):
        return v.lower() if v else v


class PasswordReset(BaseModel):
    new_password: str = Field(min_length=12, max_length=128)


class UserOption(BaseModel):
    id: int
    full_name: str
    employee_id: str