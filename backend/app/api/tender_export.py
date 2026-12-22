from datetime import datetime
from zoneinfo import ZoneInfo

from fastapi import APIRouter, Depends, Query
from fastapi.responses import Response
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.api.tenders import SORTABLE
from app.core.roles import EMPLOYEE
from app.db.session import get_db
from app.models import Tender, User
from app.services.audit import log_action
from app.services.tender_export import build_pdf, build_xlsx

router = APIRouter(prefix="/tenders", tags=["Tenders"])

DHAKA = ZoneInfo("Asia/Dhaka")
MAX_ROWS = 5000


@router.get("/export")
def export_tenders(
    file_format: str = Query(alias="format", pattern="^(xlsx|pdf)$"),
    search: str | None = None,
    status_filter: str | None = Query(default=None, alias="status"),
    category: str | None = None,
    published_from: datetime | None = None,
    published_to: datetime | None = None,
    deadline_from: datetime | None = None,
    deadline_to: datetime | None = None,
    sort_by: str = "submission_deadline",
    sort_dir: str = Query(default="desc", pattern="^(asc|desc)$"),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    query = select(Tender)

    # Same rules as the list: Employees only get tenders assigned to them.
    if user.role.name == EMPLOYEE:
        query = query.where(Tender.assigned_employee_id == user.id)

    used_filters = {}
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
        used_filters["search"] = search
    if status_filter:
        query = query.where(Tender.status == status_filter)
        used_filters["status"] = status_filter
    if category:
        query = query.where(Tender.category == category)
        used_filters["category"] = category
    if published_from:
        query = query.where(Tender.publication_date >= published_from.date())
        used_filters["published_from"] = str(published_from.date())
    if published_to:
        query = query.where(Tender.publication_date <= published_to.date())
        used_filters["published_to"] = str(published_to.date())
    if deadline_from:
        query = query.where(Tender.submission_deadline >= deadline_from)
        used_filters["deadline_from"] = str(deadline_from.date())
    if deadline_to:
        query = query.where(Tender.submission_deadline <= deadline_to)
        used_filters["deadline_to"] = str(deadline_to.date())

    column = SORTABLE.get(sort_by, Tender.submission_deadline)
    order = column.asc() if sort_dir == "asc" else column.desc()
    tenders = db.scalars(query.order_by(order, Tender.id.desc()).limit(MAX_ROWS)).all()

    now = datetime.now(DHAKA)
    stamp = now.strftime("%Y%m%d_%H%M")

    if file_format == "xlsx":
        rows = [
            [
                t.tender_id,
                t.reference_number,
                t.organization,
                t.title,
                t.category or "",
                t.publication_date,
                t.submission_deadline.astimezone(DHAKA).replace(tzinfo=None),
                t.status,
                float(t.estimated_cost) if t.estimated_cost is not None else None,
                t.assigned_employee.full_name if t.assigned_employee else "",
            ]
            for t in tenders
        ]
        content = build_xlsx(rows)
        media_type = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    else:
        rows = [
            [
                t.tender_id,
                t.organization,
                t.title,
                t.category or "-",
                t.submission_deadline.astimezone(DHAKA).strftime("%d %b %Y %H:%M"),
                t.status,
                f"{t.estimated_cost:,.2f}" if t.estimated_cost is not None else "-",
            ]
            for t in tenders
        ]
        subtitle = (
            f"Generated {now.strftime('%d %b %Y %H:%M')} by {user.full_name}. "
            f"{len(tenders)} tender(s)."
        )
        if len(tenders) == MAX_ROWS:
            subtitle += f" Limited to the first {MAX_ROWS}."
        content = build_pdf("Walton Lift - Tender Report", subtitle, rows)
        media_type = "application/pdf"

    log_action(
        db,
        user_id=user.id,
        action="Export tenders",
        module="Tenders",
        record_ref=file_format.upper(),
        details={"rows": len(tenders), "filters": used_filters},
    )
    db.commit()

    return Response(
        content=content,
        media_type=media_type,
        headers={"Content-Disposition": f'attachment; filename="tenders_{stamp}.{file_format}"'},
    )