import pytest
from pydantic import ValidationError

from app.schemas.tender import StatusChange, TenderCreate, TenderUpdate

VALID = {
    "reference_number": " REF-9 ",
    "organization": "Ministry of Health",
    "title": "Lifts",
    "submission_deadline": "2027-01-15T12:00:00+06:00",
}


def test_valid_tender_is_cleaned():
    t = TenderCreate(**VALID, location="  ")
    assert t.reference_number == "REF-9"
    assert t.location is None
    assert t.category is None


def test_empty_category_rejected():
    with pytest.raises(ValidationError):
        TenderCreate(**VALID, category="")


def test_unknown_lift_type_rejected():
    with pytest.raises(ValidationError):
        TenderCreate(**VALID, lift_type="Rocket")


def test_negative_cost_rejected():
    with pytest.raises(ValidationError):
        TenderCreate(**VALID, estimated_cost=-5)


def test_zero_lifts_rejected():
    with pytest.raises(ValidationError):
        TenderCreate(**VALID, number_of_lifts=0)


def test_update_only_contains_sent_fields():
    assert TenderUpdate(remarks="x").model_dump(exclude_unset=True) == {"remarks": "x"}


def test_unknown_status_rejected():
    with pytest.raises(ValidationError):
        StatusChange(status="Finished")


def test_valid_status_accepted():
    assert StatusChange(status="Won", remarks="  ").remarks is None