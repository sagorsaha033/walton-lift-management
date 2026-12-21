from sqlalchemy.orm import Session

from app.models import AuditLog


def log_action(
    db: Session,
    *,
    user_id: int | None,
    action: str,
    module: str,
    record_ref: str | None = None,
    details: dict | None = None,
) -> None:
    """Adds an audit entry. The caller commits, so it is saved together with the action.

    Never put passwords or hashes in details.
    """
    db.add(
        AuditLog(
            user_id=user_id,
            action=action,
            module=module,
            record_ref=record_ref,
            details=details,
        )
    )