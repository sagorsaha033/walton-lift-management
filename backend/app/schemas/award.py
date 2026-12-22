from datetime import date, datetime
from decimal import Decimal

from pydantic import BaseModel, Field, field_validator


def _clean(value):
    if isinstance(value, str):
        value = value.strip()
        return value or None
    return value


class AwardCreate(BaseModel):
    tender_pk: int
    award_reference_number: str = Field(min_length=1, max_length=100)
    award_date: date
    work_order_number: str | None = Field(default=None, max_length=100)
    work_order_date: date | None = None
    work_order_value: Decimal | None = Field(default=None, ge=0, max_digits=16, decimal_places=2)
    awarded_lift_quantity: int | None = Field(default=None, gt=0)
    project_duration_days: int | None = Field(default=None, gt=0)
    remarks: str | None = None

    @field_validator("award_reference_number", mode="before")
    @classmethod
    def strip_required(cls, v):
        return v.strip() if isinstance(v, str) else v

    @field_validator("work_order_number", "remarks", mode="before")
    @classmethod
    def clean_optional(cls, v):
        return _clean(v)


class AwardUpdate(BaseModel):
    """Every field is optional. Only the fields you send are changed."""

    award_reference_number: str | None = Field(default=None, min_length=1, max_length=100)
    award_date: date | None = None
    work_order_number: str | None = Field(default=None, max_length=100)
    work_order_date: date | None = None
    work_order_value: Decimal | None = Field(default=None, ge=0, max_digits=16, decimal_places=2)
    awarded_lift_quantity: int | None = Field(default=None, gt=0)
    project_duration_days: int | None = Field(default=None, gt=0)
    remarks: str | None = None

    @field_validator("award_reference_number", mode="before")
    @classmethod
    def strip_required(cls, v):
        return v.strip() if isinstance(v, str) else v

    @field_validator("work_order_number", "remarks", mode="before")
    @classmethod
    def clean_optional(cls, v):
        return _clean(v)


class AwardOut(BaseModel):
    id: int
    tender_pk: int
    tender_id: str | None
    tender_title: str
    organization: str
    award_reference_number: str
    award_date: date
    work_order_number: str | None
    work_order_date: date | None
    work_order_value: Decimal | None
    awarded_lift_quantity: int | None
    project_duration_days: int | None
    remarks: str | None
    created_by_name: str | None
    created_at: datetime
    updated_at: datetime