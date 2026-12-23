from datetime import date, datetime
from zoneinfo import ZoneInfo

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.api.permissions import require_roles
from app.api.projects import can_view
from app.core.roles import ADMIN, MANAGER
from app.db.session import get_db
from app.models import (
    MilestoneHistory,
    MilestoneTemplate,
    Project,
    ProjectMilestone,
    User,
)
from app.schemas.milestone import (
    MilestoneHistoryItem,
    MilestoneOut,
    MilestoneUpdate,
    ProjectProgress,
)
from app.services.audit import log_action
from app.services.progress import days_overdue, is_overdue, overall_progress

router = APIRouter(tags=["Milestones"])
MODULE = "Milestones"
DHAKA = ZoneInfo("Asia/Dhaka")

EMPLOYEE_FIELDS = {"status", "progress_percent", "remarks"}
PROGRESS_KEYS = {
    "status",
    "progress_percent",
    "remarks",
    "actual_start_date",
    "actual_completion_date",
}


def today_dhaka() -> date:
    return datetime.now(DHAKA).date()


def _json_safe(value):
    if value is None or isinstance(value, (bool, int, float, str)):
        return value
    return str(value)


def to_out(m: ProjectMilestone, today: date) -> MilestoneOut:
    return MilestoneOut(
        id=m.id,
        project_pk=m.project_id,
        position=m.position,
        name=m.name,
        weight=m.weight,
        planned_start_date=m.planned_start_date,
        planned_completion_date=m.planned_completion_date,
        actual_start_date=m.actual_start_date,
        actual_completion_date=m.actual_completion_date,
        assigned_employee_id=m.assigned_employee_id,
        assigned_employee_name=m.assigned_employee.full_name if m.assigned_employee else None,
        status=m.status,
        progress_percent=m.progress_percent,
        remarks=m.remarks,
        is_overdue=is_overdue(m.planned_completion_date, m.status, today),
        days_overdue=days_overdue(m.planned_completion_date, m.status, today),
        updated_at=m.updated_at,
    )


def build_progress(project: Project) -> ProjectProgress:
    today = today_dhaka()
    items = list(project.milestones)
    outs = [to_out(m, today) for m in items]
    return ProjectProgress(
        project_pk=project.id,
        project_id=project.project_id,
        overall_progress=overall_progress(items),
        total_weight=sum((m.weight for m in items), 0),
        total_count=len(items),
        completed_count=sum(1 for m in items if m.status == "Completed"),
        overdue_count=sum(1 for o in outs if o.is_overdue),
        milestones=outs,
    )


def can_see_milestones(user: User, project: Project) -> bool:
    if can_view(user, project):
        return True
    return any(m.assigned_employee_id == user.id for m in project.milestones)


@router.get("/projects/{project_pk}/milestones", response_model=ProjectProgress)
def list_project_milestones(
    project_pk: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    project = db.get(Project, project_pk)
    if project is None or not can_see_milestones(user, project):
        raise HTTPException(status_code=404, detail="Project not found.")
    return build_progress(project)


@router.post(
    "/projects/{project_pk}/milestones/init",
    response_model=ProjectProgress,
    status_code=status.HTTP_201_CREATED,
)
def create_milestones_from_template(
    project_pk: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles(ADMIN, MANAGER)),
):
    project = db.get(Project, project_pk)
    if project is None:
        raise HTTPException(status_code=404, detail="Project not found.")
    if project.milestones:
        raise HTTPException(status_code=409, detail="This project already has milestones.")

    templates = db.scalars(select(MilestoneTemplate).order_by(MilestoneTemplate.position)).all()
    if not templates:
        raise HTTPException(
            status_code=400,
            detail="No milestone template found. Run seed_milestones.py first.",
        )

    for position, t in enumerate(templates, start=1):
        project.milestones.append(
            ProjectMilestone(position=position, name=t.name, weight=t.weight)
        )
    try:
        db.flush()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="This project already has milestones.")
    log_action(
        db,
        user_id=user.id,
        action="Create milestones",
        module=MODULE,
        record_ref=project.project_id,
        details={"count": len(templates)},
    )
    db.commit()
    db.refresh(project)
    return build_progress(project)


@router.patch("/milestones/{milestone_id}", response_model=MilestoneOut)
def update_milestone(
    milestone_id: int,
    data: MilestoneUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    m = db.get(ProjectMilestone, milestone_id)
    if m is None:
        raise HTTPException(status_code=404, detail="Milestone not found.")

    staff = user.role.name in (ADMIN, MANAGER)
    # Employees only reach milestones assigned to them. Others look like they do not exist.
    if not staff and m.assigned_employee_id != user.id:
        raise HTTPException(status_code=404, detail="Milestone not found.")

    changes = data.model_dump(exclude_unset=True)
    if not staff and set(changes) - EMPLOYEE_FIELDS:
        raise HTTPException(
            status_code=403,
            detail="You can only update progress, status and remarks.",
        )

    for required in ("name", "weight", "status", "progress_percent"):
        if required in changes and changes[required] is None:
            raise HTTPException(status_code=400, detail=f"{required} cannot be empty.")

    new_assignee = changes.get("assigned_employee_id")
    if new_assignee is not None and new_assignee != m.assigned_employee_id:
        person = db.get(User, new_assignee)
        if person is None or not person.is_active:
            raise HTTPException(status_code=400, detail="Assigned employee not found or inactive.")

    today = today_dhaka()
    status_given = "status" in changes
    progress_given = "progress_percent" in changes
    new_status = changes.get("status", m.status)
    new_progress = changes.get("progress_percent", m.progress_percent)

    # Keep status and progress consistent.
    if status_given and progress_given:
        if new_status == "Completed" and new_progress != 100:
            raise HTTPException(status_code=400, detail="A Completed milestone must be at 100%.")
        if new_progress == 100 and new_status != "Completed":
            raise HTTPException(status_code=400, detail="A milestone at 100% must be Completed.")
        if new_status == "Not Started" and new_progress > 0:
            raise HTTPException(status_code=400, detail="A Not Started milestone must be at 0%.")
    elif status_given:
        if new_status == "Completed":
            new_progress = 100
        elif new_status == "Not Started":
            new_progress = 0
        elif m.progress_percent == 100:
            raise HTTPException(
                status_code=400,
                detail="To reopen a completed milestone, also set its progress below 100%.",
            )
    elif progress_given:
        if new_progress == 100:
            new_status = "Completed"
        elif new_progress > 0 and m.status in ("Not Started", "Completed"):
            new_status = "In Progress"

    changes["status"] = new_status
    changes["progress_percent"] = new_progress

    # Fill in actual dates automatically when they are not sent.
    if (
        new_status in ("In Progress", "Completed")
        and m.actual_start_date is None
        and "actual_start_date" not in changes
    ):
        changes["actual_start_date"] = today
    if (
        new_status == "Completed"
        and m.actual_completion_date is None
        and "actual_completion_date" not in changes
    ):
        changes["actual_completion_date"] = today
    if (
        m.status == "Completed"
        and new_status != "Completed"
        and "actual_completion_date" not in changes
    ):
        changes["actual_completion_date"] = None

    def final(key):
        return changes[key] if key in changes else getattr(m, key)

    ps, pc = final("planned_start_date"), final("planned_completion_date")
    as_, ac = final("actual_start_date"), final("actual_completion_date")
    if ps and pc and pc < ps:
        raise HTTPException(status_code=400, detail="Planned completion cannot be before planned start.")
    if as_ and ac and ac < as_:
        raise HTTPException(status_code=400, detail="Actual completion cannot be before actual start.")

    old_status, old_progress = m.status, m.progress_percent
    diff = {}
    for key, new_value in changes.items():
        old_value = getattr(m, key)
        if old_value != new_value:
            diff[key] = {"from": _json_safe(old_value), "to": _json_safe(new_value)}
            setattr(m, key, new_value)

    if diff:
        if m.status != old_status or m.progress_percent != old_progress:
            db.add(
                MilestoneHistory(
                    milestone_id=m.id,
                    from_status=old_status,
                    to_status=m.status,
                    from_progress=old_progress,
                    to_progress=m.progress_percent,
                    changed_by_id=user.id,
                    remarks=changes.get("remarks"),
                )
            )
        log_action(
            db,
            user_id=user.id,
            action="Milestone progress update" if set(diff) <= PROGRESS_KEYS else "Update milestone",
            module=MODULE,
            record_ref=f"{m.project.project_id} / {m.name}"[:100],
            details=diff,
        )
        db.commit()
        db.refresh(m)

    return to_out(m, today)


@router.get("/milestones/{milestone_id}/history", response_model=list[MilestoneHistoryItem])
def milestone_history(
    milestone_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    m = db.get(ProjectMilestone, milestone_id)
    if m is None or not can_see_milestones(user, m.project):
        raise HTTPException(status_code=404, detail="Milestone not found.")
    return [
        MilestoneHistoryItem(
            id=h.id,
            from_status=h.from_status,
            to_status=h.to_status,
            from_progress=h.from_progress,
            to_progress=h.to_progress,
            changed_by_name=h.changed_by.full_name if h.changed_by else None,
            remarks=h.remarks,
            changed_at=h.changed_at,
        )
        for h in m.history
    ]