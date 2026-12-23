from collections import defaultdict
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo

from fastapi import APIRouter, Depends
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.project_constants import PROJECT_STATUSES
from app.core.roles import EMPLOYEE
from app.core.tender_constants import TENDER_STATUSES
from app.db.session import get_db
from app.models import (
    Project,
    ProjectAssignment,
    ProjectMilestone,
    ProjectStatusHistory,
    Tender,
    TenderStatusHistory,
    User,
)
from app.schemas.dashboard import (
    ActivityItem,
    CountItem,
    DashboardData,
    DeadlineItem,
    MilestoneItem,
    MonthlyProgress,
    MonthlyTenders,
)
from app.services.progress import is_overdue, overall_progress

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])
DHAKA = ZoneInfo("Asia/Dhaka")

UPCOMING_TENDER = ("Upcoming", "Under Review", "Preparing Bid", "Ready for Submission")
SUBMITTED_TENDER = ("Submitted", "Under Evaluation")
CLOSED_PROJECT = ("Completed", "Cancelled")
CHART_COLORS_NOTE = "Colours are chosen by the frontend."


def month_keys(today, count: int = 6) -> list[str]:
    """The last `count` months as 'YYYY-MM', oldest first."""
    keys = []
    year, month = today.year, today.month
    for _ in range(count):
        keys.append(f"{year}-{month:02d}")
        month -= 1
        if month == 0:
            month, year = 12, year - 1
    return list(reversed(keys))


def month_label(key: str) -> str:
    return datetime.strptime(key, "%Y-%m").strftime("%b %Y")


@router.get("", response_model=DashboardData)
def dashboard(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    now = datetime.now(DHAKA)
    today = now.date()
    employee = user.role.name == EMPLOYEE

    # ----- scopes: what this user may see -----
    tender_scope = select(Tender)
    project_scope = select(Project)
    if employee:
        tender_scope = tender_scope.where(Tender.assigned_employee_id == user.id)
        mine = select(ProjectAssignment.project_id).where(ProjectAssignment.user_id == user.id)
        project_scope = project_scope.where(
            or_(Project.project_manager_id == user.id, Project.id.in_(mine))
        )

    tenders = db.scalars(tender_scope).all()
    projects = db.scalars(project_scope).all()
    tender_ids = {t.id for t in tenders}
    project_ids = {p.id for p in projects}

    # ----- tender counts -----
    by_tender_status = defaultdict(int)
    for t in tenders:
        by_tender_status[t.status] += 1

    # ----- project counts -----
    by_project_status = defaultdict(int)
    for p in projects:
        by_project_status[p.status] += 1

    # ----- milestones -----
    milestone_query = (
        select(ProjectMilestone)
        .join(Project, Project.id == ProjectMilestone.project_id)
        .where(Project.status.notin_(CLOSED_PROJECT))
    )
    if employee:
        milestone_query = milestone_query.where(ProjectMilestone.assigned_employee_id == user.id)
    else:
        milestone_query = milestone_query.where(Project.id.in_(project_ids)) if project_ids else milestone_query.where(False)
    open_milestones = db.scalars(milestone_query).all()
    overdue = [
        m for m in open_milestones if is_overdue(m.planned_completion_date, m.status, today)
    ]

    # ----- monthly tender activity (last 6 months) -----
    keys = month_keys(today)
    submitted_by_month = defaultdict(int)
    won_by_month = defaultdict(int)
    if tender_ids:
        history = db.scalars(
            select(TenderStatusHistory).where(
                TenderStatusHistory.tender_id.in_(tender_ids),
                TenderStatusHistory.to_status.in_(("Submitted", "Won")),
            )
        ).all()
        for h in history:
            key = h.changed_at.astimezone(DHAKA).strftime("%Y-%m")
            if key in keys:
                if h.to_status == "Submitted":
                    submitted_by_month[key] += 1
                else:
                    won_by_month[key] += 1

    # ----- monthly progress: average overall progress by month of last update -----
    progress_by_month = defaultdict(list)
    projects_with_milestones = db.scalars(
        select(Project)
        .where(Project.id.in_(project_ids) if project_ids else False)
    ).all()
    for p in projects_with_milestones:
        if p.milestones:
            key = p.updated_at.astimezone(DHAKA).strftime("%Y-%m")
            if key in keys:
                progress_by_month[key].append(overall_progress(p.milestones))

    # ----- lists -----
    deadline_rows = db.scalars(
        tender_scope.where(
            Tender.status.in_(UPCOMING_TENDER),
            Tender.submission_deadline >= now,
        )
        .order_by(Tender.submission_deadline.asc())
        .limit(5)
    ).all()

    upcoming_ms = sorted(
        [
            m
            for m in open_milestones
            if m.planned_completion_date and m.planned_completion_date >= today
            and m.planned_completion_date <= today + timedelta(days=30)
        ],
        key=lambda m: m.planned_completion_date,
    )[:5]

    tender_activity = []
    if tender_ids:
        for h in db.scalars(
            select(TenderStatusHistory)
            .where(TenderStatusHistory.tender_id.in_(tender_ids))
            .order_by(TenderStatusHistory.changed_at.desc())
            .limit(6)
        ).all():
            code = h.tender.tender_id
            text = (
                f"{code} created"
                if h.from_status is None
                else f"{code} status changed from {h.from_status} to {h.to_status}"
            )
            tender_activity.append(
                ActivityItem(
                    text=text,
                    by=h.changed_by.full_name if h.changed_by else None,
                    at=h.changed_at,
                )
            )

    project_activity = []
    if project_ids:
        for h in db.scalars(
            select(ProjectStatusHistory)
            .where(ProjectStatusHistory.project_id.in_(project_ids))
            .order_by(ProjectStatusHistory.changed_at.desc())
            .limit(6)
        ).all():
            code = h.project.project_id
            text = (
                f"{code} created"
                if h.from_status is None
                else f"{code} status changed from {h.from_status} to {h.to_status}"
            )
            project_activity.append(
                ActivityItem(
                    text=text,
                    by=h.changed_by.full_name if h.changed_by else None,
                    at=h.changed_at,
                )
            )

    return DashboardData(
        tender_total=len(tenders),
        tender_upcoming=sum(by_tender_status[s] for s in UPCOMING_TENDER),
        tender_submitted=sum(by_tender_status[s] for s in SUBMITTED_TENDER),
        tender_won=by_tender_status["Won"],
        tender_lost=by_tender_status["Lost"],
        project_total=len(projects),
        project_upcoming=by_project_status["Upcoming"]
        + by_project_status["Awarded - Awaiting Work Order"],
        project_running=by_project_status["Running"],
        project_completed=by_project_status["Completed"],
        project_on_hold=by_project_status["On Hold"],
        overdue_milestones=len(overdue),
        tender_status_chart=[
            CountItem(name=s, value=by_tender_status[s])
            for s in TENDER_STATUSES
            if by_tender_status[s] > 0
        ],
        project_status_chart=[
            CountItem(name=s, value=by_project_status[s])
            for s in PROJECT_STATUSES
            if by_project_status[s] > 0
        ],
        monthly_tenders=[
            MonthlyTenders(
                month=month_label(k), submitted=submitted_by_month[k], won=won_by_month[k]
            )
            for k in keys
        ],
        monthly_progress=[
            MonthlyProgress(
                month=month_label(k),
                progress=round(sum(progress_by_month[k]) / len(progress_by_month[k]), 1)
                if progress_by_month[k]
                else 0.0,
            )
            for k in keys
        ],
        upcoming_deadlines=[
            DeadlineItem(
                id=t.id,
                tender_id=t.tender_id,
                title=t.title,
                organization=t.organization,
                deadline=t.submission_deadline,
                status=t.status,
            )
            for t in deadline_rows
        ],
        upcoming_milestones=[
            MilestoneItem(
                id=m.id,
                project_pk=m.project_id,
                project_code=m.project.project_id,
                project_name=m.project.name,
                name=m.name,
                planned_completion_date=m.planned_completion_date,
                status=m.status,
                is_overdue=False,
            )
            for m in upcoming_ms
        ],
        recent_tender_activity=tender_activity,
        recent_project_updates=project_activity,
    )