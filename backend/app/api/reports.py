from datetime import date, datetime

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.dashboard import SUBMITTED_TENDER, UPCOMING_TENDER
from app.api.permissions import require_roles
from app.core.project_constants import PROJECT_STATUSES
from app.core.roles import ADMIN, MANAGER
from app.core.tender_constants import TENDER_STATUSES
from app.db.session import get_db
from app.models import Project, Tender, User
from app.schemas.dashboard import CountItem
from app.schemas.report import (
    OverdueMilestoneRow,
    ProjectReport,
    ProjectReportRow,
    ProjectSummary,
    TenderReport,
    TenderReportRow,
    TenderSummary,
)
from app.services.progress import days_overdue, is_overdue, overall_progress
from app.services.reports import DHAKA, date_range, group_projects, group_tenders

router = APIRouter(prefix="/reports", tags=["Reports"])

MAX_ROWS = 5000
CLOSED_PROJECT = ("Completed", "Cancelled")


def check_dates(date_from: date | None, date_to: date | None) -> None:
    if date_from and date_to and date_to < date_from:
        raise HTTPException(status_code=400, detail="The 'to' date cannot be before the 'from' date.")


def build_tender_report(db: Session, date_from: date | None, date_to: date | None) -> TenderReport:
    check_dates(date_from, date_to)
    start, end = date_range(date_from, date_to)

    query = select(Tender)
    if start:
        query = query.where(Tender.submission_deadline >= start)
    if end:
        query = query.where(Tender.submission_deadline < end)
    found = db.scalars(
        query.order_by(Tender.submission_deadline.desc()).limit(MAX_ROWS + 1)
    ).all()
    limit_reached = len(found) > MAX_ROWS
    tenders = found[:MAX_ROWS]

    by_status = {s: 0 for s in TENDER_STATUSES}
    for t in tenders:
        by_status[t.status] = by_status.get(t.status, 0) + 1

    return TenderReport(
        summary=TenderSummary(
            total=len(tenders),
            upcoming=sum(by_status.get(s, 0) for s in UPCOMING_TENDER),
            submitted=sum(by_status.get(s, 0) for s in SUBMITTED_TENDER),
            won=by_status.get("Won", 0),
            lost=by_status.get("Lost", 0),
            not_participated=by_status.get("Not Participated", 0),
        ),
        by_status=[CountItem(name=s, value=n) for s, n in by_status.items() if n > 0],
        by_organization=group_tenders(tenders, lambda t: t.organization),
        by_category=group_tenders(tenders, lambda t: t.category or "No category"),
        by_employee=group_tenders(
            tenders,
            lambda t: t.assigned_employee.full_name if t.assigned_employee else "Unassigned",
        ),
        rows=[
            TenderReportRow(
                id=t.id,
                tender_id=t.tender_id,
                organization=t.organization,
                title=t.title,
                category=t.category,
                status=t.status,
                deadline=t.submission_deadline,
                estimated_cost=t.estimated_cost,
                assigned_to=t.assigned_employee.full_name if t.assigned_employee else None,
            )
            for t in tenders
        ],
        row_limit_reached=limit_reached,
    )


def build_project_report(db: Session, date_from: date | None, date_to: date | None) -> ProjectReport:
    check_dates(date_from, date_to)
    start, end = date_range(date_from, date_to)
    today = datetime.now(DHAKA).date()

    query = select(Project)
    if start:
        query = query.where(Project.created_at >= start)
    if end:
        query = query.where(Project.created_at < end)
    found = db.scalars(query.order_by(Project.created_at.desc()).limit(MAX_ROWS + 1)).all()
    limit_reached = len(found) > MAX_ROWS
    projects = found[:MAX_ROWS]

    by_status = {s: 0 for s in PROJECT_STATUSES}
    rows = []
    overdue_rows = []
    progress_values = []
    delayed = 0
    people_pairs = []

    for p in projects:
        by_status[p.status] = by_status.get(p.status, 0) + 1
        milestones = list(p.milestones)
        active = p.status not in CLOSED_PROJECT

        late = [
            m
            for m in milestones
            if active and is_overdue(m.planned_completion_date, m.status, today)
        ]
        past_expected = bool(
            active and p.expected_completion_date and p.expected_completion_date < today
        )
        if late or past_expected:
            delayed += 1

        progress = overall_progress(milestones) if milestones else None
        if progress is not None:
            progress_values.append(progress)

        for m in late:
            overdue_rows.append(
                OverdueMilestoneRow(
                    milestone_id=m.id,
                    project_pk=p.id,
                    project_code=p.project_id,
                    project_name=p.name,
                    milestone=m.name,
                    planned_completion_date=m.planned_completion_date,
                    days_overdue=days_overdue(m.planned_completion_date, m.status, today),
                    assigned_to=m.assigned_employee.full_name if m.assigned_employee else None,
                    status=m.status,
                )
            )

        people = {a.user.full_name for a in p.assignments}
        if p.project_manager:
            people.add(p.project_manager.full_name)
        for name in people:
            people_pairs.append((name, p.status))

        rows.append(
            ProjectReportRow(
                id=p.id,
                project_id=p.project_id,
                name=p.name,
                client=p.client_organization,
                status=p.status,
                manager=p.project_manager.full_name if p.project_manager else None,
                expected_completion_date=p.expected_completion_date,
                progress=progress,
                overdue_count=len(late),
            )
        )

    overdue_rows.sort(key=lambda r: -r.days_overdue)
    average = round(sum(progress_values) / len(progress_values), 1) if progress_values else 0.0

    return ProjectReport(
        summary=ProjectSummary(
            total=len(projects),
            upcoming=by_status.get("Upcoming", 0) + by_status.get("Awarded - Awaiting Work Order", 0),
            running=by_status.get("Running", 0),
            completed=by_status.get("Completed", 0),
            on_hold=by_status.get("On Hold", 0),
            delayed=delayed,
            average_progress=average,
        ),
        by_status=[CountItem(name=s, value=n) for s, n in by_status.items() if n > 0],
        by_organization=group_projects((p.client_organization, p.status) for p in projects),
        by_employee=group_projects(people_pairs),
        rows=rows,
        overdue_milestones=overdue_rows,
        row_limit_reached=limit_reached,
    )


@router.get("/tenders", response_model=TenderReport)
def tender_report(
    date_from: date | None = None,
    date_to: date | None = None,
    db: Session = Depends(get_db),
    _user: User = Depends(require_roles(ADMIN, MANAGER)),
):
    return build_tender_report(db, date_from, date_to)


@router.get("/projects", response_model=ProjectReport)
def project_report(
    date_from: date | None = None,
    date_to: date | None = None,
    db: Session = Depends(get_db),
    _user: User = Depends(require_roles(ADMIN, MANAGER)),
):
    return build_project_report(db, date_from, date_to)