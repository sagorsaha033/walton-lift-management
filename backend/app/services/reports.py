from collections import defaultdict
from datetime import date, datetime, time, timedelta
from zoneinfo import ZoneInfo

from app.schemas.report import ProjectGroup, TenderGroup

DHAKA = ZoneInfo("Asia/Dhaka")


def date_range(date_from: date | None, date_to: date | None):
    """Turns two dates into a start (included) and an end (excluded) moment, Dhaka time.

    The 'to' date is included in full, so the end is the start of the next day.
    """
    start = datetime.combine(date_from, time.min, tzinfo=DHAKA) if date_from else None
    end = (
        datetime.combine(date_to + timedelta(days=1), time.min, tzinfo=DHAKA)
        if date_to
        else None
    )
    return start, end


def group_tenders(tenders, key_fn) -> list[TenderGroup]:
    """Counts tenders per group: total, won, lost. Biggest group first."""
    groups = defaultdict(lambda: [0, 0, 0])
    for t in tenders:
        g = groups[key_fn(t)]
        g[0] += 1
        if t.status == "Won":
            g[1] += 1
        if t.status == "Lost":
            g[2] += 1
    rows = [TenderGroup(name=k, total=v[0], won=v[1], lost=v[2]) for k, v in groups.items()]
    rows.sort(key=lambda r: (-r.total, r.name))
    return rows


def group_projects(pairs) -> list[ProjectGroup]:
    """pairs is a list of (group name, project status). Counts total, running, completed."""
    groups = defaultdict(lambda: [0, 0, 0])
    for name, status in pairs:
        g = groups[name]
        g[0] += 1
        if status == "Running":
            g[1] += 1
        if status == "Completed":
            g[2] += 1
    rows = [ProjectGroup(name=k, total=v[0], running=v[1], completed=v[2]) for k, v in groups.items()]
    rows.sort(key=lambda r: (-r.total, r.name))
    return rows