from datetime import date, datetime
from decimal import Decimal
from typing import Annotated

from pydantic import AfterValidator, BaseModel, Field, field_validator, model_validator

from app.core.milestone_constants import MILESTONE_STATUSES


def _one_of(allowed: list[str]):
    def check(value: str) -> str:
        if value not in allowed:
            raise ValueError(f"Must be one of: {', '.join(allowed)}")
        return value

    return check


MilestoneStatus = Annotated[str, AfterValidator(_one_of(MILESTONE_STATUSES))]


def _clean(value):
    if isinstance(value, str):
        value = value.strip()
        return value or None
    return value


class MilestoneUpdate(BaseModel):
    """Every field is optional. Only the fields you send are changed."""

    name: str | None = Field(default=None, min_length=1, max_length=120)
    weight: Decimal | None = Field(default=None, ge=0, max_digits=6, decimal_places=2)
    planned_start_date: date | None = None
    planned_completion_date: date | None = None
    actual_start_date: date | None = None
    actual_completion_date: date | None = None
    assigned_employee_id: int | None = None
    status: MilestoneStatus | None = None
    progress_percent: int | None = Field(default=None, ge=0, le=100)
    remarks: str | None = Field(default=None, max_length=2000)

    @field_validator("name", mode="before")
    @classmethod
    def strip_name(cls, v):
        return v.strip() if isinstance(v, str) else v

    @field_validator("remarks", mode="before")
    @classmethod
    def clean_remarks(cls, v):
        return _clean(v)

    @model_validator(mode="after")
    def dates_make_sense(self):
        if (
            self.planned_start_date
            and self.planned_completion_date
            and self.planned_completion_date < self.planned_start_date
        ):
            raise ValueError("Planned completion cannot be before planned start.")
        if (
            self.actual_start_date
            and self.actual_completion_date
            and self.actual_completion_date < self.actual_start_date
        ):
            raise ValueError("Actual completion cannot be before actual start.")
        return self


class MilestoneOut(BaseModel):
    id: int
    project_pk: int
    position: int
    name: str
    weight: Decimal
    planned_start_date: date | None
    planned_completion_date: date | None
    actual_start_date: date | None
    actual_completion_date: date | None
    assigned_employee_id: int | None
    assigned_employee_name: str | None
    status: str
    progress_percent: int
    remarks: str | None
    is_overdue: bool
    days_overdue: int
    updated_at: datetime


class ProjectProgress(BaseModel):
    project_pk: int
    project_id: str | None
    overall_progress: float
    total_weight: Decimal
    total_count: int
    completed_count: int
    overdue_count: int
    milestones: list[MilestoneOut]


class MilestoneHistoryItem(BaseModel):
    id: int
    from_status: str | None
    to_status: str
    from_progress: int | None
    to_progress: int
    changed_by_name: str | None
    remarks: str | None
    changed_at: datetime


class TemplateOut(BaseModel):
    id: int
    position: int
    name: str
    weight: Decimal


class TemplateUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=120)
    weight: Decimal | None = Field(default=None, ge=0, max_digits=6, decimal_places=2)

    @field_validator("name", mode="before")
    @classmethod
    def strip_name(cls, v):
        return v.strip() if isinstance(v, str) else v


class MilestoneOverviewItem(MilestoneOut):
    project_code: str | None
    project_name: str
    client_organization: str


class MilestoneOverview(BaseModel):
    overdue_count: int
    upcoming_count: int
    delayed_count: int
    items: list[MilestoneOverviewItem]