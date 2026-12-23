from datetime import date, datetime
from decimal import Decimal

from pydantic import BaseModel

from app.schemas.dashboard import CountItem


class TenderGroup(BaseModel):
    name: str
    total: int
    won: int
    lost: int


class ProjectGroup(BaseModel):
    name: str
    total: int
    running: int
    completed: int


class TenderSummary(BaseModel):
    total: int
    upcoming: int
    submitted: int
    won: int
    lost: int
    not_participated: int


class TenderReportRow(BaseModel):
    id: int
    tender_id: str | None
    organization: str
    title: str
    category: str | None
    status: str
    deadline: datetime
    estimated_cost: Decimal | None
    assigned_to: str | None


class TenderReport(BaseModel):
    summary: TenderSummary
    by_status: list[CountItem]
    by_organization: list[TenderGroup]
    by_category: list[TenderGroup]
    by_employee: list[TenderGroup]
    rows: list[TenderReportRow]
    row_limit_reached: bool


class ProjectSummary(BaseModel):
    total: int
    upcoming: int
    running: int
    completed: int
    on_hold: int
    delayed: int
    average_progress: float


class ProjectReportRow(BaseModel):
    id: int
    project_id: str | None
    name: str
    client: str
    status: str
    manager: str | None
    expected_completion_date: date | None
    progress: float | None
    overdue_count: int


class OverdueMilestoneRow(BaseModel):
    milestone_id: int
    project_pk: int
    project_code: str | None
    project_name: str
    milestone: str
    planned_completion_date: date | None
    days_overdue: int
    assigned_to: str | None
    status: str


class ProjectReport(BaseModel):
    summary: ProjectSummary
    by_status: list[CountItem]
    by_organization: list[ProjectGroup]
    by_employee: list[ProjectGroup]
    rows: list[ProjectReportRow]
    overdue_milestones: list[OverdueMilestoneRow]
    row_limit_reached: bool