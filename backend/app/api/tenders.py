from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.api.permissions import require_roles
from app.core.roles import ADMIN, EMPLOYEE, MANAGER
from app.core.tender_constants import DEFAULT_STATUS
from app.db.session import get_db
from app.models import Tender, TenderStatusHistory, User
from app.schemas.tender import (
    StatusChange,
    StatusHistoryItem,
    TenderCreate,
    TenderDetail,
    TenderListItem,
    TenderPage,
    TenderUpdate,
)
from app.services.audit import log_action

router = APIRouter(prefix="/tenders", tags=["Tenders"])
MODULE = "Tenders"

SORTABLE = {
    "tender_id": Tender.tender_id,
    "organization": Tender.organization,
    "status": Tender.status,
    "category": Tender.category,
    "submission_deadline": Tender.submission_deadline,
    "publication_date": Tender.publication_date,
    "created_at": Tender.created_at,
}


def to_list_item(t: Tender) -> TenderListItem:
    return TenderListItem(
        id=t.id,
        tender_id=t.tender_id,
        reference_number=t.reference_number,
        organization=t.organization,
        title=t.title,
        category=t.category,
        status=t.status,
        submission_deadline=t.submission_deadline,
        publication_date=t.publication_date,
        estimated_cost=t.estimated_cost,
        assigned_employee_name=t.assigned_employee.full_name if t.assigned_employee else None,
    )


def to_detail(t: Tender) -> TenderDetail:
    return TenderDetail(
        **to_list_item(t).model_dump(),
        opening_date=t.opening_date,
        tender_security=t.tender_security,
        location=t.location,
        lift_type=t.lift_type,
        lift_capacity_kg=t.lift_capacity_kg,
        number_of_lifts=t.number_of_lifts,
        number_of_stops=t.number_of_stops,
        speed_mps=t.speed_mps,
        eligibility_requirements=t.eligibility_requirements,
        remarks=t.remarks,
        assigned_employee_id=t.assigned_employee_id,
        created_by_name=t.created_by.full_name if t.created_by else None,
        created_at=t.created_at,
        updated_at=t.updated_at,
    )


def can_view(user: User, tender: Tender) -> bool:
    if user.role.name in (ADMIN, MANAGER):
        return True
    return tender.assigned_employee_id == user.id


def _json_safe(value):
    """Turns dates and decimals into text so they can be stored in the audit log."""
    if value is None or isinstance(value, (bool, int, float, str)):
        return value
    return str(value)


@router.get("", response_model=TenderPage)
def list_tenders(
    search: str | None = Query(default=None, description="Tender ID, reference or organization"),
    status_filter: str | None = Query(default=None, alias="status"),
    category: str | None = None,
    published_from: datetime | None = None,
    published_to: datetime | None = None,
    deadline_from: datetime | None = None,
    deadline_to: datetime | None = None,
    sort_by: str = "submission_deadline",
    sort_dir: str = Query(default="desc", pattern="^(asc|desc)$"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    query = select(Tender)

    if user.role.name == EMPLOYEE:
        query = query.where(Tender.assigned_employee_id == user.id)

    if search:
        like = f"%{search.strip()}%"
        query = query.where(
            or_(
                Tender.tender_id.ilike(like),
                Tender.reference_number.ilike(like),
                Tender.organization.ilike(like),
                Tender.title.ilike(like),
            )
        )
    if status_filter:
        query = query.where(Tender.status == status_filter)
    if category:
        query = query.where(Tender.category == category)
    if published_from:
        query = query.where(Tender.publication_date >= published_from.date())
    if published_to:
        query = query.where(Tender.publication_date <= published_to.date())
    if deadline_from:
        query = query.where(Tender.submission_deadline >= deadline_from)
    if deadline_to:
        query = query.where(Tender.submission_deadline <= deadline_to)

    total = db.scalar(select(func.count()).select_from(query.subquery())) or 0

    column = SORTABLE.get(sort_by, Tender.submission_deadline)
    order = column.asc() if sort_dir == "asc" else column.desc()
    rows = db.scalars(
        query.order_by(order, Tender.id.desc()).limit(page_size).offset((page - 1) * page_size)
    ).all()

    return TenderPage(
        items=[to_list_item(t) for t in rows],
        total=total,
        page=page,
        page_size=page_size,
    )


@router.post("", response_model=TenderDetail, status_code=status.HTTP_201_CREATED)
def create_tender(
    data: TenderCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles(ADMIN, MANAGER)),
):
    if data.assigned_employee_id is not None:
        assignee = db.get(User, data.assigned_employee_id)
        if assignee is None or not assignee.is_active:
            raise HTTPException(status_code=400, detail="Assigned employee not found or inactive.")

    values = data.model_dump()
    typed_id = values.pop("tender_id")
    if typed_id and db.scalar(select(Tender).where(Tender.tender_id == typed_id)):
        raise HTTPException(status_code=409, detail="That Tender ID is already in use.")

    tender = Tender(**values, status=DEFAULT_STATUS, created_by_id=user.id)
    db.add(tender)
    try:
        db.flush()  # gives the row its number
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="A tender with this reference number already exists for that organization.",
        )

    if typed_id:
        tender.tender_id = typed_id
    else:
        year = datetime.now(timezone.utc).year
        base = f"TND-{year}-{tender.id:04d}"
        # If a hand-typed ID already took this number, add a suffix.
        suffix = 0
        candidate = base
        while db.scalar(
            select(Tender.id).where(Tender.tender_id == candidate, Tender.id != tender.id)
        ):
            suffix += 1
            candidate = f"{base}-{suffix}"
        tender.tender_id = candidate

    db.add(
        TenderStatusHistory(
            tender_id=tender.id,
            from_status=None,
            to_status=DEFAULT_STATUS,
            changed_by_id=user.id,
            remarks="Tender created",
        )
    )
    log_action(
        db,
        user_id=user.id,
        action="Create tender",
        module=MODULE,
        record_ref=tender.tender_id,
        details={"organization": tender.organization, "reference_number": tender.reference_number},
    )
    db.commit()
    db.refresh(tender)
    return to_detail(tender)


@router.get("/{tender_pk}", response_model=TenderDetail)
def get_tender(
    tender_pk: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    tender = db.get(Tender, tender_pk)
    # Employees get 404 for tenders that are not theirs, so IDs cannot be probed.
    if tender is None or not can_view(user, tender):
        raise HTTPException(status_code=404, detail="Tender not found.")
    return to_detail(tender)


@router.patch("/{tender_pk}", response_model=TenderDetail)
def update_tender(
    tender_pk: int,
    data: TenderUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles(ADMIN, MANAGER)),
):
    tender = db.get(Tender, tender_pk)
    if tender is None:
        raise HTTPException(status_code=404, detail="Tender not found.")

    changes = data.model_dump(exclude_unset=True)

    if "tender_id" in changes:
        if changes["tender_id"] is None:
            raise HTTPException(status_code=400, detail="Tender ID cannot be empty.")
        clash = db.scalar(
            select(Tender).where(Tender.tender_id == changes["tender_id"], Tender.id != tender.id)
        )
        if clash:
            raise HTTPException(status_code=409, detail="That Tender ID is already in use.")

    # These fields cannot be emptied.
    for required in ("reference_number", "organization", "title", "submission_deadline"):
        if required in changes and changes[required] is None:
            raise HTTPException(status_code=400, detail=f"{required} cannot be empty.")

    if changes.get("assigned_employee_id") is not None:
        assignee = db.get(User, changes["assigned_employee_id"])
        if assignee is None or not assignee.is_active:
            raise HTTPException(status_code=400, detail="Assigned employee not found or inactive.")

    diff = {}
    for key, new_value in changes.items():
        old_value = getattr(tender, key)
        if old_value != new_value:
            diff[key] = {"from": _json_safe(old_value), "to": _json_safe(new_value)}
            setattr(tender, key, new_value)

    if diff:
        try:
            db.flush()
        except IntegrityError:
            db.rollback()
            raise HTTPException(
                status_code=409,
                detail="A tender with this reference number already exists for that organization.",
            )
        log_action(
            db,
            user_id=user.id,
            action="Assign tender" if set(diff) == {"assigned_employee_id"} else "Update tender",
            module=MODULE,
            record_ref=tender.tender_id,
            details=diff,
        )
        db.commit()
        db.refresh(tender)

    return to_detail(tender)


@router.post("/{tender_pk}/status", response_model=TenderDetail)
def change_status(
    tender_pk: int,
    data: StatusChange,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles(ADMIN, MANAGER)),
):
    tender = db.get(Tender, tender_pk)
    if tender is None:
        raise HTTPException(status_code=404, detail="Tender not found.")
    if tender.status == data.status:
        raise HTTPException(status_code=400, detail="The tender already has that status.")

    old_status = tender.status
    tender.status = data.status
    db.add(
        TenderStatusHistory(
            tender_id=tender.id,
            from_status=old_status,
            to_status=data.status,
            changed_by_id=user.id,
            remarks=data.remarks,
        )
    )
    log_action(
        db,
        user_id=user.id,
        action="Tender status change",
        module=MODULE,
        record_ref=tender.tender_id,
        details={"status": {"from": old_status, "to": data.status}},
    )
    db.commit()
    db.refresh(tender)
    return to_detail(tender)


@router.get("/{tender_pk}/history", response_model=list[StatusHistoryItem])
def tender_history(
    tender_pk: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    tender = db.get(Tender, tender_pk)
    if tender is None or not can_view(user, tender):
        raise HTTPException(status_code=404, detail="Tender not found.")
    return [
        StatusHistoryItem(
            id=h.id,
            from_status=h.from_status,
            to_status=h.to_status,
            changed_by_name=h.changed_by.full_name if h.changed_by else None,
            remarks=h.remarks,
            changed_at=h.changed_at,
        )
        for h in tender.history
    ]