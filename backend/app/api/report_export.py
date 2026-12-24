from datetime import date, datetime

from fastapi import APIRouter, Depends, Query
from fastapi.responses import Response
from sqlalchemy.orm import Session

from app.api.permissions import require_roles
from app.api.reports import MAX_ROWS, build_project_report, build_tender_report
from app.core.roles import ADMIN, MANAGER
from app.db.session import get_db
from app.models import User
from app.services.audit import log_action
from app.services.report_export import (
    project_report_pdf,
    project_report_xlsx,
    tender_report_pdf,
    tender_report_xlsx,
)
from app.services.reports import DHAKA

router = APIRouter(prefix="/reports", tags=["Reports"])

XLSX_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"


def describe_period(date_from: date | None, date_to: date | None) -> str:
    if date_from and date_to:
        return f"{date_from:%d %b %Y} to {date_to:%d %b %Y}"
    if date_from:
        return f"from {date_from:%d %b %Y}"
    if date_to:
        return f"up to {date_to:%d %b %Y}"
    return "all dates"


def _respond(content: bytes, file_format: str, base: str, now: datetime) -> Response:
    media_type = XLSX_TYPE if file_format == "xlsx" else "application/pdf"
    stamp = now.strftime("%Y%m%d_%H%M")
    return Response(
        content=content,
        media_type=media_type,
        headers={"Content-Disposition": f'attachment; filename="{base}_{stamp}.{file_format}"'},
    )


@router.get("/tenders/export")
def export_tender_report(
    file_format: str = Query(alias="format", pattern="^(xlsx|pdf)$"),
    date_from: date | None = None,
    date_to: date | None = None,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles(ADMIN, MANAGER)),
):
    report = build_tender_report(db, date_from, date_to)
    now = datetime.now(DHAKA)
    period = describe_period(date_from, date_to)
    generated = f"{now:%d %b %Y %H:%M} by {user.full_name}"

    if file_format == "xlsx":
        content = tender_report_xlsx(report, period, generated)
    else:
        subtitle = f"Generated {generated}. Submission deadline: {period}. {report.summary.total} tender(s)."
        if report.row_limit_reached:
            subtitle += f" Limited to the first {MAX_ROWS}."
        content = tender_report_pdf(report, subtitle)

    log_action(
        db,
        user_id=user.id,
        action="Export report",
        module="Reports",
        record_ref=f"Tenders {file_format.upper()}",
        details={"rows": report.summary.total, "period": period},
    )
    db.commit()
    return _respond(content, file_format, "tender_report", now)


@router.get("/projects/export")
def export_project_report(
    file_format: str = Query(alias="format", pattern="^(xlsx|pdf)$"),
    date_from: date | None = None,
    date_to: date | None = None,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles(ADMIN, MANAGER)),
):
    report = build_project_report(db, date_from, date_to)
    now = datetime.now(DHAKA)
    period = describe_period(date_from, date_to)
    generated = f"{now:%d %b %Y %H:%M} by {user.full_name}"

    if file_format == "xlsx":
        content = project_report_xlsx(report, period, generated)
    else:
        subtitle = f"Generated {generated}. Project created: {period}. {report.summary.total} project(s)."
        if report.row_limit_reached:
            subtitle += f" Limited to the first {MAX_ROWS}."
        content = project_report_pdf(report, subtitle)

    log_action(
        db,
        user_id=user.id,
        action="Export report",
        module="Reports",
        record_ref=f"Projects {file_format.upper()}",
        details={"rows": report.summary.total, "period": period},
    )
    db.commit()
    return _respond(content, file_format, "project_report", now)