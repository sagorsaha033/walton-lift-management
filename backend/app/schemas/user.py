from datetime import datetime

from pydantic import BaseModel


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