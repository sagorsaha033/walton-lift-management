from datetime import date, datetime, timedelta, timezone
from zoneinfo import ZoneInfo

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.api.permissions import require_roles
from app.core.project_constants import DEFAULT_PROJECT_STATUS
from app.core.roles import ADMIN, EMPLOYEE, MANAGER
from app.db.session import get_db
from app.models import (
    Project,
    ProjectAssignment,
    ProjectStatusHistory,
    TenderAward,
    User,
)
from app.schemas.project import (
    AssignedEmployee,
    ProjectCreate,
    ProjectDetail,
    ProjectFromAward,
    ProjectHistoryItem,
    ProjectListItem,
    ProjectPage,
    ProjectStatusChange,
    ProjectUpdate,
)
from app.services.audit import log_action

router = APIRouter(prefix="/projects", tags=["Projects"])
MODULE = "Projects"
DHAKA = ZoneInfo("Asia/Dhaka")
AWAITING = "Awaiting Work Order"
AWAITING_STATUS = "Awarded - Awaiting Work Order"

SORTABLE = {
    "project_id": Project.project_id,
    "name": Project.name,
    "client_organization": Project.client_organization,
    "status": Project.status,
    "start_date": Project.start_date,
    "expected_completion_date": Project.expected_completion_date,
    "created_at": Project.created_at,
}


# ---------- helpers ----------


def to_list_item(p: Project) -> ProjectListItem:
    return ProjectListItem(
        id=p.id,
        project_id=p.project_id,
        name=p.name,
        client_organization=p.client_organization,
        category=p.category,
        status=p.status,
        start_date=p.start_date,
        expected_completion_date=p.expected_completion_date,
        project_manager_name=p.project_manager.full_name if p.project_manager else None,
        employee_count=len(p.assignments),
    )


def to_detail(p: Project) -> ProjectDetail:
    team = sorted((a.user for a in p.assignments), key=lambda u: u.full_name)
    return ProjectDetail(
        **to_list_item(p).model_dump(),
        award_id=p.award_id,
        award_reference=p.award.award_reference_number if p.award else None,
        work_order_number=p.award.work_order_number if p.award else None,
        tender_pk=p.tender_id,
        tender_code=p.tender.tender_id if p.tender else None,
        location=p.location,
        lift_type=p.lift_type,
        lift_capacity_kg=p.lift_capacity_kg,
        number_of_lifts=p.number_of_lifts,
        number_of_stops=p.number_of_stops,
        actual_completion_date=p.actual_completion_date,
        description=p.description,
        remarks=p.remarks,
        project_manager_id=p.project_manager_id,
        assigned_employees=[
            AssignedEmployee(id=u.id, full_name=u.full_name, employee_id=u.employee_id)
            for u in team
        ],
        created_by_name=p.created_by.full_name if p.created_by else None,
        created_at=p.created_at,
        updated_at=p.updated_at,
    )


def can_view(user: User, project: Project) -> bool:
    if user.role.name in (ADMIN, MANAGER):
        return True
    if project.project_manager_id == user.id:
        return True
    return any(a.user_id == user.id for a in project.assignments)


def _json_safe(value):
    if value is None or isinstance(value, (bool, int, float, str)):
        return value
    return str(value)


def _active_users(db: Session, ids) -> list[User]:
    ids = set(ids)
    if not ids:
        return []
    users = db.scalars(select(User).where(User.id.in_(ids), User.is_active.is_(True))).all()
    if len(users) != len(ids):
        raise HTTPException(
            status_code=400,
            detail="One or more selected people were not found or are inactive.",
        )
    return list(users)


def _save_new_project(
    db: Session,
    user: User,
    values: dict,
    employee_ids: list[int],
    typed_id: str | None,
) -> Project:
    if typed_id and db.scalar(select(Project.id).where(Project.project_id == typed_id)):
        raise HTTPException(status_code=409, detail="That Project ID is already in use.")

    project = Project(**values, created_by_id=user.id)
    db.add(project)
    try:
        db.flush()  # gives the row its number
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409, detail="A project already exists for this award."
        )

    if typed_id:
        project.project_id = typed_id
    else:
        base = f"PRJ-{datetime.now(timezone.utc).year}-{project.id:04d}"
        suffix = 0
        candidate = base
        while db.scalar(
            select(Project.id).where(Project.project_id == candidate, Project.id != project.id)
        ):
            suffix += 1
            candidate = f"{base}-{suffix}"
        project.project_id = candidate

    for uid in set(employee_ids):
        db.add(ProjectAssignment(project_id=project.id, user_id=uid))

    db.add(
        ProjectStatusHistory(
            project_id=project.id,
            from_status=None,
            to_status=project.status,
            changed_by_id=user.id,
            remarks="Project created",
        )
    )
    log_action(
        db,
        user_id=user.id,
        action="Create project",
        module=MODULE,
        record_ref=project.project_id,
        details={
            "client_organization": project.client_organization,
            "award_id": project.award_id,
        },
    )
    db.commit()
    db.refresh(project)
    return project


# ---------- list and view ----------


@router.get("", response_model=ProjectPage)
def list_projects(
    search: str | None = Query(default=None, description="Project ID, name or client"),
    status_filter: str | None = Query(default=None, alias="status"),
    category: str | None = None,
    manager_id: int | None = None,
    assigned_to: int | None = None,
    completion_from: date | None = None,
    completion_to: date | None = None,
    sort_by: str = "created_at",
    sort_dir: str = Query(default="desc", pattern="^(asc|desc)$"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    query = select(Project)

    if user.role.name == EMPLOYEE:
        mine = select(ProjectAssignment.project_id).where(ProjectAssignment.user_id == user.id)
        query = query.where(or_(Project.project_manager_id == user.id, Project.id.in_(mine)))

    if search:
        like = f"%{search.strip()}%"
        query = query.where(
            or_(
                Project.project_id.ilike(like),
                Project.name.ilike(like),
                Project.client_organization.ilike(like),
            )
        )
    if status_filter:
        query = query.where(Project.status == status_filter)
    if category:
        query = query.where(Project.category == category)
    if manager_id:
        query = query.where(Project.project_manager_id == manager_id)
    if assigned_to:
        theirs = select(ProjectAssignment.project_id).where(ProjectAssignment.user_id == assigned_to)
        query = query.where(Project.id.in_(theirs))
    if completion_from:
        query = query.where(Project.expected_completion_date >= completion_from)
    if completion_to:
        query = query.where(Project.expected_completion_date <= completion_to)

    total = db.scalar(select(func.count()).select_from(query.subquery())) or 0

    column = SORTABLE.get(sort_by, Project.created_at)
    order = column.asc() if sort_dir == "asc" else column.desc()
    rows = db.scalars(
        query.order_by(order, Project.id.desc()).limit(page_size).offset((page - 1) * page_size)
    ).all()

    return ProjectPage(
        items=[to_list_item(p) for p in rows],
        total=total,
        page=page,
        page_size=page_size,
    )


@router.get("/{project_pk}", response_model=ProjectDetail)
def get_project(
    project_pk: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    project = db.get(Project, project_pk)
    # Employees get 404 for projects that are not theirs, so IDs cannot be probed.
    if project is None or not can_view(user, project):
        raise HTTPException(status_code=404, detail="Project not found.")
    return to_detail(project)


@router.get("/{project_pk}/history", response_model=list[ProjectHistoryItem])
def project_history(
    project_pk: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    project = db.get(Project, project_pk)
    if project is None or not can_view(user, project):
        raise HTTPException(status_code=404, detail="Project not found.")
    return [
        ProjectHistoryItem(
            id=h.id,
            from_status=h.from_status,
            to_status=h.to_status,
            changed_by_name=h.changed_by.full_name if h.changed_by else None,
            remarks=h.remarks,
            changed_at=h.changed_at,
        )
        for h in project.history
    ]


# ---------- create ----------


@router.post("", response_model=ProjectDetail, status_code=status.HTTP_201_CREATED)
def create_project(
    data: ProjectCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles(ADMIN, MANAGER)),
):
    values = data.model_dump()
    typed_id = values.pop("project_id")
    employee_ids = values.pop("employee_ids")
    values["tender_id"] = None

    if data.award_id is not None:
        award = db.get(TenderAward, data.award_id)
        if award is None:
            raise HTTPException(status_code=404, detail="Award not found.")
        if db.scalar(select(Project.id).where(Project.award_id == award.id)):
            raise HTTPException(status_code=409, detail="A project already exists for this award.")
        values["tender_id"] = award.tender_id

    _active_users(db, ([data.project_manager_id] if data.project_manager_id else []) + employee_ids)

    project = _save_new_project(db, user, values, employee_ids, typed_id)
    return to_detail(project)


@router.post("/from-award/{award_id}", response_model=ProjectDetail, status_code=status.HTTP_201_CREATED)
def create_project_from_award(
    award_id: int,
    data: ProjectFromAward | None = None,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles(ADMIN, MANAGER)),
):
    """Creates a project filled in from the tender and the award."""
    data = data or ProjectFromAward()
    award = db.get(TenderAward, award_id)
    if award is None:
        raise HTTPException(status_code=404, detail="Award not found.")
    if db.scalar(select(Project.id).where(Project.award_id == award.id)):
        raise HTTPException(status_code=409, detail="A project already exists for this award.")

    _active_users(
        db, ([data.project_manager_id] if data.project_manager_id else []) + data.employee_ids
    )

    tender = award.tender
    start = award.work_order_date
    expected = (
        start + timedelta(days=award.project_duration_days)
        if start and award.project_duration_days
        else None
    )
    values = {
        "award_id": award.id,
        "tender_id": tender.id,
        "name": tender.title,
        "client_organization": tender.organization,
        "category": tender.category,
        "location": tender.location,
        "lift_type": tender.lift_type,
        "lift_capacity_kg": tender.lift_capacity_kg,
        "number_of_lifts": award.awarded_lift_quantity or tender.number_of_lifts,
        "number_of_stops": tender.number_of_stops,
        "start_date": start,
        "expected_completion_date": expected,
        "status": DEFAULT_PROJECT_STATUS if award.work_order_number else AWAITING_STATUS,
        "project_manager_id": data.project_manager_id,
    }
    project = _save_new_project(db, user, values, data.employee_ids, None)
    return to_detail(project)


# ---------- edit ----------


@router.patch("/{project_pk}", response_model=ProjectDetail)
def update_project(
    project_pk: int,
    data: ProjectUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles(ADMIN, MANAGER)),
):
    project = db.get(Project, project_pk)
    if project is None:
        raise HTTPException(status_code=404, detail="Project not found.")

    changes = data.model_dump(exclude_unset=True)
    employee_ids = changes.pop("employee_ids", None)

    for required in ("project_id", "name", "client_organization"):
        if required in changes and changes[required] is None:
            raise HTTPException(status_code=400, detail=f"{required} cannot be empty.")

    if "project_id" in changes:
        clash = db.scalar(
            select(Project.id).where(
                Project.project_id == changes["project_id"], Project.id != project.id
            )
        )
        if clash:
            raise HTTPException(status_code=409, detail="That Project ID is already in use.")

    # The dates must still make sense after the change.
    def final(key):
        return changes[key] if key in changes else getattr(project, key)

    start, expected, actual = (
        final("start_date"),
        final("expected_completion_date"),
        final("actual_completion_date"),
    )
    if start and expected and expected < start:
        raise HTTPException(
            status_code=400, detail="Expected completion date cannot be before the start date."
        )
    if start and actual and actual < start:
        raise HTTPException(
            status_code=400, detail="Actual completion date cannot be before the start date."
        )

    new_manager = changes.get("project_manager_id")
    if new_manager is not None and new_manager != project.project_manager_id:
        _active_users(db, [new_manager])

    diff = {}
    for key, new_value in changes.items():
        old_value = getattr(project, key)
        if old_value != new_value:
            diff[key] = {"from": _json_safe(old_value), "to": _json_safe(new_value)}
            setattr(project, key, new_value)

    if employee_ids is not None:
        wanted = set(employee_ids)
        current = {a.user_id: a for a in project.assignments}
        added = wanted - set(current)
        removed = set(current) - wanted
        added_users = {u.id: u for u in _active_users(db, added)}
        for uid in removed:
            project.assignments.remove(current[uid])
        for uid in added:
            project.assignments.append(ProjectAssignment(user_id=uid))
        if added or removed:
            diff["assigned_employees"] = {
                "added": sorted(added_users[uid].full_name for uid in added),
                "removed": sorted(current[uid].user.full_name for uid in removed),
            }

    if diff:
        try:
            db.flush()
        except IntegrityError:
            db.rollback()
            raise HTTPException(status_code=409, detail="This change clashes with an existing record.")
        team_only = set(diff) <= {"project_manager_id", "assigned_employees"}
        log_action(
            db,
            user_id=user.id,
            action="Assign project team" if team_only else "Update project",
            module=MODULE,
            record_ref=project.project_id,
            details=diff,
        )
        db.commit()
        db.refresh(project)

    return to_detail(project)


# ---------- status ----------


@router.post("/{project_pk}/status", response_model=ProjectDetail)
def change_project_status(
    project_pk: int,
    data: ProjectStatusChange,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles(ADMIN, MANAGER)),
):
    project = db.get(Project, project_pk)
    if project is None:
        raise HTTPException(status_code=404, detail="Project not found.")
    if project.status == data.status:
        raise HTTPException(status_code=400, detail="The project already has that status.")

    old_status = project.status
    project.status = data.status
    details = {"status": {"from": old_status, "to": data.status}}

    if data.status == "Completed" and project.actual_completion_date is None:
        today = datetime.now(DHAKA).date()
        project.actual_completion_date = today
        details["actual_completion_date"] = {"from": None, "to": str(today)}

    db.add(
        ProjectStatusHistory(
            project_id=project.id,
            from_status=old_status,
            to_status=data.status,
            changed_by_id=user.id,
            remarks=data.remarks,
        )
    )
    log_action(
        db,
        user_id=user.id,
        action="Project status change",
        module=MODULE,
        record_ref=project.project_id,
        details=details,
    )
    db.commit()
    db.refresh(project)
    return to_detail(project)