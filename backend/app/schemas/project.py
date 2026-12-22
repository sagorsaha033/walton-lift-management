from datetime import date, datetime
from typing import Annotated

from pydantic import AfterValidator, BaseModel, Field, field_validator, model_validator

from app.core.project_constants import DEFAULT_PROJECT_STATUS, PROJECT_STATUSES
from app.schemas.tender import Category, LiftType


def _one_of(allowed: list[str]):
    def check(value: str) -> str:
        if value not in allowed:
            raise ValueError(f"Must be one of: {', '.join(allowed)}")
        return value

    return check


ProjectStatus = Annotated[str, AfterValidator(_one_of(PROJECT_STATUSES))]


def _clean(value):
    if isinstance(value, str):
        value = value.strip()
        return value or None
    return value


def _check_dates(start, expected, actual):
    if start and expected and expected < start:
        raise ValueError("Expected completion date cannot be before the start date.")
    if start and actual and actual < start:
        raise ValueError("Actual completion date cannot be before the start date.")


class ProjectCreate(BaseModel):
    project_id: str | None = Field(default=None, max_length=30)
    award_id: int | None = None
    name: str = Field(min_length=1)
    client_organization: str = Field(min_length=1, max_length=200)
    category: Category | None = None
    location: str | None = Field(default=None, max_length=200)
    lift_type: LiftType | None = None
    lift_capacity_kg: int | None = Field(default=None, gt=0)
    number_of_lifts: int | None = Field(default=None, gt=0)
    number_of_stops: int | None = Field(default=None, gt=0)
    start_date: date | None = None
    expected_completion_date: date | None = None
    actual_completion_date: date | None = None
    status: ProjectStatus = DEFAULT_PROJECT_STATUS
    description: str | None = None
    remarks: str | None = None
    project_manager_id: int | None = None
    employee_ids: list[int] = Field(default_factory=list, max_length=200)

    @field_validator("name", "client_organization", mode="before")
    @classmethod
    def strip_required(cls, v):
        return v.strip() if isinstance(v, str) else v

    @field_validator("project_id", "location", "description", "remarks", mode="before")
    @classmethod
    def clean_optional(cls, v):
        return _clean(v)

    @model_validator(mode="after")
    def dates_make_sense(self):
        _check_dates(self.start_date, self.expected_completion_date, self.actual_completion_date)
        return self


class ProjectFromAward(BaseModel):
    project_manager_id: int | None = None
    employee_ids: list[int] = Field(default_factory=list, max_length=200)


class ProjectUpdate(BaseModel):
    """Every field is optional. Only the fields you send are changed.

    Send employee_ids to replace the whole list of assigned employees.
    Status is changed with its own endpoint, so it is kept in the history.
    """

    project_id: str | None = Field(default=None, min_length=1, max_length=30)
    name: str | None = Field(default=None, min_length=1)
    client_organization: str | None = Field(default=None, min_length=1, max_length=200)
    category: Category | None = None
    location: str | None = Field(default=None, max_length=200)
    lift_type: LiftType | None = None
    lift_capacity_kg: int | None = Field(default=None, gt=0)
    number_of_lifts: int | None = Field(default=None, gt=0)
    number_of_stops: int | None = Field(default=None, gt=0)
    start_date: date | None = None
    expected_completion_date: date | None = None
    actual_completion_date: date | None = None
    description: str | None = None
    remarks: str | None = None
    project_manager_id: int | None = None
    employee_ids: list[int] | None = Field(default=None, max_length=200)

    @field_validator("project_id", "name", "client_organization", mode="before")
    @classmethod
    def strip_required(cls, v):
        return v.strip() if isinstance(v, str) else v

    @field_validator("location", "description", "remarks", mode="before")
    @classmethod
    def clean_optional(cls, v):
        return _clean(v)

    @model_validator(mode="after")
    def dates_make_sense(self):
        _check_dates(self.start_date, self.expected_completion_date, self.actual_completion_date)
        return self


class ProjectStatusChange(BaseModel):
    status: ProjectStatus
    remarks: str | None = Field(default=None, max_length=1000)

    @field_validator("remarks", mode="before")
    @classmethod
    def clean_remarks(cls, v):
        return _clean(v)


class ProjectListItem(BaseModel):
    id: int
    project_id: str | None
    name: str
    client_organization: str
    category: str | None
    status: str
    start_date: date | None
    expected_completion_date: date | None
    project_manager_name: str | None
    employee_count: int


class ProjectPage(BaseModel):
    items: list[ProjectListItem]
    total: int
    page: int
    page_size: int


class AssignedEmployee(BaseModel):
    id: int
    full_name: str
    employee_id: str


class ProjectDetail(ProjectListItem):
    award_id: int | None
    award_reference: str | None
    work_order_number: str | None
    tender_pk: int | None
    tender_code: str | None
    location: str | None
    lift_type: str | None
    lift_capacity_kg: int | None
    number_of_lifts: int | None
    number_of_stops: int | None
    actual_completion_date: date | None
    description: str | None
    remarks: str | None
    project_manager_id: int | None
    assigned_employees: list[AssignedEmployee]
    created_by_name: str | None
    created_at: datetime
    updated_at: datetime


class ProjectHistoryItem(BaseModel):
    id: int
    from_status: str | None
    to_status: str
    changed_by_name: str | None
    remarks: str | None
    changed_at: datetime