"""Creates the 10 default milestone stages. Safe to run again: it never duplicates."""
from sqlalchemy import select

from app.core.milestone_constants import DEFAULT_MILESTONES
from app.db.session import SessionLocal
from app.models import MilestoneTemplate


def main() -> None:
    db = SessionLocal()
    try:
        added = 0
        for position, (name, weight) in enumerate(DEFAULT_MILESTONES, start=1):
            if not db.scalar(select(MilestoneTemplate).where(MilestoneTemplate.name == name)):
                db.add(MilestoneTemplate(name=name, position=position, weight=weight))
                added += 1
        db.commit()
        print(f"Added {added} milestone template(s).")
    finally:
        db.close()


if __name__ == "__main__":
    main()