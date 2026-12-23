import pytest
from pydantic import ValidationError

from app.schemas.milestone import MilestoneUpdate


def test_progress_over_100_rejected():
    with pytest.raises(ValidationError):
        MilestoneUpdate(progress_percent=101)


def test_unknown_status_rejected():
    with pytest.raises(ValidationError):
        MilestoneUpdate(status="Finished")


def test_planned_completion_before_start_rejected():
    with pytest.raises(ValidationError):
        MilestoneUpdate(planned_start_date="2026-12-10", planned_completion_date="2026-12-01")


def test_negative_weight_rejected():
    with pytest.raises(ValidationError):
        MilestoneUpdate(weight=-1)


def test_update_only_contains_sent_fields():
    assert MilestoneUpdate(remarks="  x ").model_dump(exclude_unset=True) == {"remarks": "x"}