from datetime import timedelta

from fastapi import APIRouter, Depends, Query
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.api.milestones import to_out, today_dhaka
from app.core.roles import EMPLOYEE
from app.db.session import get_db
from app.models import Project, ProjectMilestone, User
from app.schemas.milestone import MilestoneOverview, MilestoneOverviewItem

router = APIRouter(tags=["Milestones"])

UPCOMING_DAYS = 30
EXCLUDED_PROJECT_STATUSES = ("Completed", "Cancelled")


@router.get("/milestones/overview", response_model=MilestoneOverview)
def milestone_overview(
    view: str = Query(default="overdue", pattern="^(overdue|upcoming|delayed)$"),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    today = today_dhaka()
    horizon = today + timedelta(days=UPCOMING_DAYS)

    base = (
        select(ProjectMilestone)
        .join(Project, Project.id == ProjectMilestone.project_id)
        .where(Project.status.notin_(EXCLUDED_PROJECT_STATUSES))
    )
    if user.role.name == EMPLOYEE:
        base = base.where(ProjectMilestone.assigned_employee_id == user.id)

    not_done = ProjectMilestone.status != "Completed"
    overdue_q = base.where(not_done, ProjectMilestone.planned_completion_date < today)
    upcoming_q = base.where(
        not_done,
        ProjectMilestone.planned_completion_date >= today,
        ProjectMilestone.planned_completion_date <= horizon,
    )
    delayed_q = base.where(ProjectMilestone.status.in_(("Delayed", "On Hold")))

    def count(q):
        return len(db.scalars(q).all())

    queries = {"overdue": overdue_q, "upcoming": upcoming_q, "delayed": delayed_q}
    rows = db.scalars(
        queries[view].order_by(
            ProjectMilestone.planned_completion_date.asc().nulls_last(), ProjectMilestone.id
        )
    ).all()

    items = [
        MilestoneOverviewItem(
            **to_out(m, today).model_dump(),
            project_code=m.project.project_id,
            project_name=m.project.name,
            client_organization=m.project.client_organization,
        )
        for m in rows
    ]
    return MilestoneOverview(
        overdue_count=count(overdue_q),
        upcoming_count=count(upcoming_q),
        delayed_count=count(delayed_q),
        items=items,
    )