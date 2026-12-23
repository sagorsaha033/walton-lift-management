from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.api.permissions import require_roles
from app.core.roles import ADMIN, MANAGER
from app.db.session import get_db
from app.models import MilestoneTemplate, User
from app.schemas.milestone import TemplateOut, TemplateUpdate
from app.services.audit import log_action

router = APIRouter(prefix="/milestone-templates", tags=["Milestones"])


@router.get("", response_model=list[TemplateOut])
def list_templates(
    db: Session = Depends(get_db),
    _user: User = Depends(require_roles(ADMIN, MANAGER)),
):
    rows = db.scalars(select(MilestoneTemplate).order_by(MilestoneTemplate.position)).all()
    return [TemplateOut(id=t.id, position=t.position, name=t.name, weight=t.weight) for t in rows]


@router.patch("/{template_id}", response_model=TemplateOut)
def update_template(
    template_id: int,
    data: TemplateUpdate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_roles(ADMIN)),
):
    t = db.get(MilestoneTemplate, template_id)
    if t is None:
        raise HTTPException(status_code=404, detail="Template not found.")

    changes = data.model_dump(exclude_unset=True)
    diff = {}
    for key, new_value in changes.items():
        if new_value is None:
            raise HTTPException(status_code=400, detail=f"{key} cannot be empty.")
        old_value = getattr(t, key)
        if old_value != new_value:
            diff[key] = {"from": str(old_value), "to": str(new_value)}
            setattr(t, key, new_value)

    if diff:
        try:
            db.flush()
        except IntegrityError:
            db.rollback()
            raise HTTPException(status_code=409, detail="Another template already has that name.")
        log_action(
            db,
            user_id=admin.id,
            action="Update milestone template",
            module="Milestones",
            record_ref=t.name,
            details=diff,
        )
        db.commit()
        db.refresh(t)

    return TemplateOut(id=t.id, position=t.position, name=t.name, weight=t.weight)