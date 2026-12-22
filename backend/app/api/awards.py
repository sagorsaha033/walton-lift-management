from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.api.permissions import require_roles
from app.core.roles import ADMIN, EMPLOYEE, MANAGER
from app.db.session import get_db
from app.models import Tender, TenderAward, User
from app.schemas.award import AwardCreate, AwardOut, AwardUpdate
from app.services.audit import log_action

router = APIRouter(prefix="/awards", tags=["Awards"])
MODULE = "Awards"


def to_out(a: TenderAward) -> AwardOut:
    return AwardOut(
        id=a.id,
        tender_pk=a.tender_id,
        tender_id=a.tender.tender_id,
        tender_title=a.tender.title,
        organization=a.tender.organization,
        award_reference_number=a.award_reference_number,
        award_date=a.award_date,
        work_order_number=a.work_order_number,
        work_order_date=a.work_order_date,
        work_order_value=a.work_order_value,
        awarded_lift_quantity=a.awarded_lift_quantity,
        project_duration_days=a.project_duration_days,
        remarks=a.remarks,
        created_by_name=a.created_by.full_name if a.created_by else None,
        created_at=a.created_at,
        updated_at=a.updated_at,
    )


def can_view(user: User, award: TenderAward) -> bool:
    if user.role.name in (ADMIN, MANAGER):
        return True
    return award.tender.assigned_employee_id == user.id


def _json_safe(value):
    if value is None or isinstance(value, (bool, int, float, str)):
        return value
    return str(value)


def _duplicate_message(db: Session, data, exclude_id: int | None = None) -> str | None:
    """Friendly message when a reference or work order number is already used."""
    ref = getattr(data, "award_reference_number", None)
    if ref:
        q = select(TenderAward.id).where(TenderAward.award_reference_number == ref)
        if exclude_id:
            q = q.where(TenderAward.id != exclude_id)
        if db.scalar(q):
            return "That award reference number is already in use."
    wo = getattr(data, "work_order_number", None)
    if wo:
        q = select(TenderAward.id).where(TenderAward.work_order_number == wo)
        if exclude_id:
            q = q.where(TenderAward.id != exclude_id)
        if db.scalar(q):
            return "That work order number is already in use."
    return None


@router.get("", response_model=list[AwardOut])
def list_awards(
    limit: int = Query(default=100, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    query = select(TenderAward).order_by(TenderAward.award_date.desc(), TenderAward.id.desc())
    if user.role.name == EMPLOYEE:
        query = query.join(Tender, Tender.id == TenderAward.tender_id).where(
            Tender.assigned_employee_id == user.id
        )
    rows = db.scalars(query.limit(limit).offset(offset)).all()
    return [to_out(a) for a in rows]


@router.get("/by-tender/{tender_pk}", response_model=AwardOut)
def get_award_for_tender(
    tender_pk: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    award = db.scalar(select(TenderAward).where(TenderAward.tender_id == tender_pk))
    if award is None or not can_view(user, award):
        raise HTTPException(status_code=404, detail="No award recorded for this tender.")
    return to_out(award)


@router.get("/{award_id}", response_model=AwardOut)
def get_award(
    award_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    award = db.get(TenderAward, award_id)
    if award is None or not can_view(user, award):
        raise HTTPException(status_code=404, detail="Award not found.")
    return to_out(award)


@router.post("", response_model=AwardOut, status_code=status.HTTP_201_CREATED)
def create_award(
    data: AwardCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles(ADMIN, MANAGER)),
):
    tender = db.get(Tender, data.tender_pk)
    if tender is None:
        raise HTTPException(status_code=404, detail="Tender not found.")
    if tender.status != "Won":
        raise HTTPException(
            status_code=400,
            detail="An award can only be recorded for a tender with status Won.",
        )
    if db.scalar(select(func.count()).select_from(TenderAward).where(TenderAward.tender_id == tender.id)):
        raise HTTPException(status_code=409, detail="This tender already has an award recorded.")

    message = _duplicate_message(db, data)
    if message:
        raise HTTPException(status_code=409, detail=message)

    values = data.model_dump()
    values.pop("tender_pk")
    award = TenderAward(tender_id=tender.id, created_by_id=user.id, **values)
    db.add(award)
    try:
        db.flush()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="This award clashes with an existing record (tender, reference or work order number).",
        )
    log_action(
        db,
        user_id=user.id,
        action="Create award",
        module=MODULE,
        record_ref=tender.tender_id,
        details={
            "award_reference_number": award.award_reference_number,
            "work_order_number": award.work_order_number,
        },
    )
    db.commit()
    db.refresh(award)
    return to_out(award)


@router.patch("/{award_id}", response_model=AwardOut)
def update_award(
    award_id: int,
    data: AwardUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles(ADMIN, MANAGER)),
):
    award = db.get(TenderAward, award_id)
    if award is None:
        raise HTTPException(status_code=404, detail="Award not found.")

    changes = data.model_dump(exclude_unset=True)
    for required in ("award_reference_number", "award_date"):
        if required in changes and changes[required] is None:
            raise HTTPException(status_code=400, detail=f"{required} cannot be empty.")

    message = _duplicate_message(db, data, exclude_id=award.id)
    if message:
        raise HTTPException(status_code=409, detail=message)

    diff = {}
    for key, new_value in changes.items():
        old_value = getattr(award, key)
        if old_value != new_value:
            diff[key] = {"from": _json_safe(old_value), "to": _json_safe(new_value)}
            setattr(award, key, new_value)

    if diff:
        try:
            db.flush()
        except IntegrityError:
            db.rollback()
            raise HTTPException(status_code=409, detail="This change clashes with an existing record.")
        log_action(
            db,
            user_id=user.id,
            action="Update award",
            module=MODULE,
            record_ref=award.tender.tender_id,
            details=diff,
        )
        db.commit()
        db.refresh(award)

    return to_out(award)