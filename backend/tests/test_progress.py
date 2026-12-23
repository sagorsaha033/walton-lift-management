from datetime import date
from types import SimpleNamespace

from app.services.progress import days_overdue, is_overdue, overall_progress


def item(weight, progress):
    return SimpleNamespace(weight=weight, progress_percent=progress)


def test_empty_list_is_zero():
    assert overall_progress([]) == 0.0


def test_weighted_progress():
    # (20 x 100 + 80 x 50) / 100 = 60
    assert overall_progress([item(20, 100), item(80, 50)]) == 60.0


def test_zero_weights_is_zero():
    assert overall_progress([item(0, 100), item(0, 50)]) == 0.0


def test_overdue_rules():
    today = date(2026, 12, 22)
    assert is_overdue(date(2026, 12, 20), "In Progress", today) is True
    assert days_overdue(date(2026, 12, 20), "In Progress", today) == 2
    assert is_overdue(date(2026, 12, 20), "Completed", today) is False
    assert is_overdue(date(2026, 12, 22), "In Progress", today) is False
    assert is_overdue(None, "Not Started", today) is False