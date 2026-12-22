import pytest
from pydantic import ValidationError

from app.schemas.project import ProjectCreate, ProjectFromAward, ProjectStatusChange, ProjectUpdate


def test_valid_project_is_cleaned():
    p = ProjectCreate(name=" Hospital lifts ", client_organization="Ministry of Health", location="  ")
    assert p.name == "Hospital lifts"
    assert p.location is None
    assert p.status == "Planning"
    assert p.employee_ids == []


def test_unknown_status_rejected():
    with pytest.raises(ValidationError):
        ProjectCreate(name="X", client_organization="Y", status="Finished")


def test_completion_before_start_rejected():
    with pytest.raises(ValidationError):
        ProjectCreate(
            name="X",
            client_organization="Y",
            start_date="2026-12-10",
            expected_completion_date="2026-12-01",
        )


def test_zero_lifts_rejected():
    with pytest.raises(ValidationError):
        ProjectCreate(name="X", client_organization="Y", number_of_lifts=0)


def test_update_only_contains_sent_fields():
    assert ProjectUpdate(remarks="x").model_dump(exclude_unset=True) == {"remarks": "x"}


def test_from_award_defaults_and_status_change():
    d = ProjectFromAward()
    assert d.project_manager_id is None and d.employee_ids == []
    assert ProjectStatusChange(status="Running", remarks="  ").remarks is None