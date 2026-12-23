from datetime import date
from decimal import Decimal


def overall_progress(items) -> float:
    """Weighted progress (0 to 100). Each item needs .weight and .progress_percent."""
    total_weight = sum((Decimal(str(i.weight)) for i in items), Decimal(0))
    if total_weight <= 0:
        return 0.0
    done = sum(
        (Decimal(str(i.weight)) * Decimal(i.progress_percent) for i in items),
        Decimal(0),
    )
    return float(round(done / total_weight, 1))


def is_overdue(planned_completion: date | None, status: str, today: date) -> bool:
    """Overdue = planned completion date has passed and the milestone is not Completed."""
    return bool(planned_completion) and status != "Completed" and planned_completion < today


def days_overdue(planned_completion: date | None, status: str, today: date) -> int:
    if is_overdue(planned_completion, status, today):
        return (today - planned_completion).days
    return 0