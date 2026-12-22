import pytest
from pydantic import ValidationError

from app.schemas.award import AwardCreate, AwardUpdate

VALID = {"tender_pk": 1, "award_reference_number": " AW-1 ", "award_date": "2026-12-01"}


def test_valid_award_is_cleaned():
    a = AwardCreate(**VALID, work_order_number="  ")
    assert a.award_reference_number == "AW-1"
    assert a.work_order_number is None


def test_missing_award_date_rejected():
    with pytest.raises(ValidationError):
        AwardCreate(tender_pk=1, award_reference_number="AW-1")


def test_negative_value_rejected():
    with pytest.raises(ValidationError):
        AwardCreate(**VALID, work_order_value=-1)


def test_zero_quantity_rejected():
    with pytest.raises(ValidationError):
        AwardCreate(**VALID, awarded_lift_quantity=0)


def test_update_only_contains_sent_fields():
    assert AwardUpdate(remarks="x").model_dump(exclude_unset=True) == {"remarks": "x"}