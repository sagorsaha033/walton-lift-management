from datetime import date
from types import SimpleNamespace

from app.services.reports import date_range, group_projects, group_tenders


def tender(org, status):
    return SimpleNamespace(organization=org, status=status)


def test_date_range_includes_the_whole_last_day():
    start, end = date_range(date(2026, 12, 1), date(2026, 12, 31))
    assert start.date() == date(2026, 12, 1)
    assert end.date() == date(2027, 1, 1)


def test_date_range_open_ended():
    assert date_range(None, None) == (None, None)


def test_group_tenders_counts_and_sorts():
    rows = group_tenders(
        [tender("A", "Won"), tender("A", "Lost"), tender("B", "Won"), tender("A", "Upcoming")],
        lambda t: t.organization,
    )
    assert rows[0].name == "A"
    assert (rows[0].total, rows[0].won, rows[0].lost) == (3, 1, 1)
    assert (rows[1].name, rows[1].total, rows[1].won) == ("B", 1, 1)


def test_group_tenders_empty():
    assert group_tenders([], lambda t: t.organization) == []


def test_group_projects_counts():
    rows = group_projects([("X", "Running"), ("X", "Completed"), ("Y", "Running")])
    assert (rows[0].name, rows[0].total, rows[0].running, rows[0].completed) == ("X", 2, 1, 1)