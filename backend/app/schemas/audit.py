from datetime import datetime

from pydantic import BaseModel


class AuditLogOut(BaseModel):
    id: int
    created_at: datetime
    user_name: str | None
    user_email: str | None
    action: str
    module: str
    record_ref: str | None
    details: dict | None