from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.permissions import require_roles
from app.core.roles import ADMIN
from app.db.session import get_db
from app.models import AuditLog, User
from app.schemas.audit import AuditLogOut

router = APIRouter(prefix="/audit-logs", tags=["Audit Logs"])


@router.get("", response_model=list[AuditLogOut])
def list_audit_logs(
    module: str | None = None,
    limit: int = Query(default=100, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    _admin: User = Depends(require_roles(ADMIN)),
):
    query = select(AuditLog).order_by(AuditLog.created_at.desc(), AuditLog.id.desc())
    if module:
        query = query.where(AuditLog.module == module)
    rows = db.scalars(query.limit(limit).offset(offset)).all()
    return [
        AuditLogOut(
            id=r.id,
            created_at=r.created_at,
            user_name=r.user.full_name if r.user else None,
            user_email=r.user.email if r.user else None,
            action=r.action,
            module=r.module,
            record_ref=r.record_ref,
            details=r.details,
        )
        for r in rows
    ]