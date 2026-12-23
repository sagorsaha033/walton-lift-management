from datetime import date, datetime

from sqlalchemy import Date, DateTime, ForeignKey, Integer, Numeric, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.project_constants import DEFAULT_PROJECT_STATUS
from app.db.base import Base


class Project(Base):
    __tablename__ = "projects"

    id: Mapped[int] = mapped_column(primary_key=True)
    # Filled in right after creation, for example PRJ-2026-0001.
    project_id: Mapped[str | None] = mapped_column(String(30), unique=True, index=True)

    # One project per award (unique). RESTRICT blocks deleting an award that has a project.
    award_id: Mapped[int | None] = mapped_column(
        ForeignKey("tender_awards.id", ondelete="RESTRICT"), unique=True
    )
    tender_id: Mapped[int | None] = mapped_column(
        ForeignKey("tenders.id", ondelete="RESTRICT"), index=True
    )

    name: Mapped[str] = mapped_column(Text, nullable=False)
    client_organization: Mapped[str] = mapped_column(String(200), nullable=False, index=True)
    category: Mapped[str | None] = mapped_column(String(40), index=True)
    location: Mapped[str | None] = mapped_column(String(200))

    lift_type: Mapped[str | None] = mapped_column(String(40))
    lift_capacity_kg: Mapped[int | None] = mapped_column(Integer)
    number_of_lifts: Mapped[int | None] = mapped_column(Integer)
    number_of_stops: Mapped[int | None] = mapped_column(Integer)

    start_date: Mapped[date | None] = mapped_column(Date)
    expected_completion_date: Mapped[date | None] = mapped_column(Date, index=True)
    actual_completion_date: Mapped[date | None] = mapped_column(Date)

    status: Mapped[str] = mapped_column(
        String(40), nullable=False, default=DEFAULT_PROJECT_STATUS, index=True
    )
    description: Mapped[str | None] = mapped_column(Text)
    remarks: Mapped[str | None] = mapped_column(Text)

    project_manager_id: Mapped[int | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"), index=True
    )
    created_by_id: Mapped[int | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL")
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )

    award = relationship("TenderAward")
    tender = relationship("Tender")
    project_manager = relationship("User", foreign_keys=[project_manager_id])
    created_by = relationship("User", foreign_keys=[created_by_id])
    assignments = relationship(
        "ProjectAssignment", back_populates="project", cascade="all, delete-orphan"
    )
    history = relationship(
        "ProjectStatusHistory",
        back_populates="project",
        order_by="ProjectStatusHistory.changed_at.desc()",
        cascade="all, delete-orphan",
    )

    milestones = relationship(
        "ProjectMilestone",
        back_populates="project",
        order_by="ProjectMilestone.position",
        cascade="all, delete-orphan",
    )