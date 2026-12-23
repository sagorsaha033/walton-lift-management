from datetime import date, datetime

from pydantic import BaseModel


class CountItem(BaseModel):
    name: str
    value: int


class MonthlyTenders(BaseModel):
    month: str
    submitted: int
    won: int


class MonthlyProgress(BaseModel):
    month: str
    progress: float


class DeadlineItem(BaseModel):
    id: int
    tender_id: str | None
    title: str
    organization: str
    deadline: datetime
    status: str


class MilestoneItem(BaseModel):
    id: int
    project_pk: int
    project_code: str | None
    project_name: str
    name: str
    planned_completion_date: date | None
    status: str
    is_overdue: bool


class ActivityItem(BaseModel):
    text: str
    by: str | None
    at: datetime


class DashboardData(BaseModel):
    tender_total: int
    tender_upcoming: int
    tender_submitted: int
    tender_won: int
    tender_lost: int
    project_total: int
    project_upcoming: int
    project_running: int
    project_completed: int
    project_on_hold: int
    overdue_milestones: int
    tender_status_chart: list[CountItem]
    project_status_chart: list[CountItem]
    monthly_tenders: list[MonthlyTenders]
    monthly_progress: list[MonthlyProgress]
    upcoming_deadlines: list[DeadlineItem]
    upcoming_milestones: list[MilestoneItem]
    recent_tender_activity: list[ActivityItem]
    recent_project_updates: list[ActivityItem]