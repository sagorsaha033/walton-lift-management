from datetime import date, datetime
from decimal import Decimal
from typing import Annotated

from pydantic import AfterValidator, BaseModel, Field, field_validator

from app.core.tender_constants import LIFT_TYPES, TENDER_CATEGORIES, TENDER_STATUSES


def _one_of(allowed: list[str]):
    def check(value: str) -> str:
        if value not in allowed:
            raise ValueError(f"Must be one of: {', '.join(allowed)}")
        return value

    return check


Category = Annotated[str, AfterValidator(_one_of(TENDER_CATEGORIES))]
Status = Annotated[str, AfterValidator(_one_of(TENDER_STATUSES))]
LiftType = Annotated[str, AfterValidator(_one_of(LIFT_TYPES))]


def _clean(value):
    if isinstance(value, str):
        value = value.strip()
        return value or None
    return value


class TenderCreate(BaseModel):
    tender_id: str | None = Field(default=None, max_length=30)
    reference_number: str = Field(min_length=1, max_length=100)
    organization: str = Field(min_length=1, max_length=200)
    title: str = Field(min_length=1)
    category: Category | None = None
    publication_date: date | None = None
    submission_deadline: datetime
    opening_date: datetime | None = None
    estimated_cost: Decimal | None = Field(default=None, ge=0, max_digits=16, decimal_places=2)
    tender_security: Decimal | None = Field(default=None, ge=0, max_digits=16, decimal_places=2)
    location: str | None = Field(default=None, max_length=200)
    lift_type: LiftType | None = None
    lift_capacity_kg: int | None = Field(default=None, gt=0)
    number_of_lifts: int | None = Field(default=None, gt=0)
    number_of_stops: int | None = Field(default=None, gt=0)
    speed_mps: Decimal | None = Field(default=None, gt=0, max_digits=5, decimal_places=2)
    eligibility_requirements: str | None = None
    remarks: str | None = None
    assigned_employee_id: int | None = None

    @field_validator("reference_number", "organization", "title", mode="before")
    @classmethod
    def strip_required(cls, v):
        return v.strip() if isinstance(v, str) else v

    @field_validator(
        "tender_id", "location", "eligibility_requirements", "remarks", mode="before"
    )
    @classmethod
    def clean_optional(cls, v):
        return _clean(v)


class TenderListItem(BaseModel):
    id: int
    tender_id: str | None
    reference_number: str
    organization: str
    title: str
    category: str | None
    status: str
    submission_deadline: datetime
    publication_date: date | None
    estimated_cost: Decimal | None
    assigned_employee_name: str | None


class TenderPage(BaseModel):
    items: list[TenderListItem]
    total: int
    page: int
    page_size: int


class TenderDetail(TenderListItem):
    opening_date: datetime | None
    tender_security: Decimal | None
    location: str | None
    lift_type: str | None
    lift_capacity_kg: int | None
    number_of_lifts: int | None
    number_of_stops: int | None
    speed_mps: Decimal | None
    eligibility_requirements: str | None
    remarks: str | None
    assigned_employee_id: int | None
    created_by_name: str | None
    created_at: datetime
    updated_at: datetime


class TenderUpdate(BaseModel):
    """Every field is optional. Only the fields you send are changed."""

    tender_id: str | None = Field(default=None, min_length=1, max_length=30)
    reference_number: str | None = Field(default=None, min_length=1, max_length=100)
    organization: str | None = Field(default=None, min_length=1, max_length=200)
    title: str | None = Field(default=None, min_length=1)
    category: Category | None = None
    publication_date: date | None = None
    submission_deadline: datetime | None = None
    opening_date: datetime | None = None
    estimated_cost: Decimal | None = Field(default=None, ge=0, max_digits=16, decimal_places=2)
    tender_security: Decimal | None = Field(default=None, ge=0, max_digits=16, decimal_places=2)
    location: str | None = Field(default=None, max_length=200)
    lift_type: LiftType | None = None
    lift_capacity_kg: int | None = Field(default=None, gt=0)
    number_of_lifts: int | None = Field(default=None, gt=0)
    number_of_stops: int | None = Field(default=None, gt=0)
    speed_mps: Decimal | None = Field(default=None, gt=0, max_digits=5, decimal_places=2)
    eligibility_requirements: str | None = None
    remarks: str | None = None
    assigned_employee_id: int | None = None

    @field_validator(
        "tender_id", "reference_number", "organization", "title", mode="before"
    )
    @classmethod
    def strip_required(cls, v):
        return v.strip() if isinstance(v, str) else v

    @field_validator("location", "eligibility_requirements", "remarks", mode="before")
    @classmethod
    def clean_optional(cls, v):
        return _clean(v)


class StatusChange(BaseModel):
    status: Status
    remarks: str | None = Field(default=None, max_length=1000)

    @field_validator("remarks", mode="before")
    @classmethod
    def clean_remarks(cls, v):
        return _clean(v)


class StatusHistoryItem(BaseModel):
    id: int
    from_status: str | None
    to_status: str
    changed_by_name: str | None
    remarks: str | None
    changed_at: datetime