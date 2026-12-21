from datetime import date, datetime
from decimal import Decimal

from sqlalchemy import (
    Date,
    DateTime,
    ForeignKey,
    Integer,
    Numeric,
    String,
    Text,
    UniqueConstraint,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.tender_constants import DEFAULT_STATUS
from app.db.base import Base


class Tender(Base):
    __tablename__ = "tenders"
    __table_args__ = (
        UniqueConstraint("organization", "reference_number", name="uq_tender_org_reference"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    # Filled in right after the row is created, for example TND-2026-0001.
    tender_id: Mapped[str | None] = mapped_column(String(30), unique=True, index=True)
    reference_number: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    organization: Mapped[str] = mapped_column(String(200), nullable=False, index=True)
    title: Mapped[str] = mapped_column(Text, nullable=False)
    category: Mapped[str] = mapped_column(String(40), nullable=False, index=True)

    publication_date: Mapped[date | None] = mapped_column(Date, index=True)
    submission_deadline: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, index=True
    )
    opening_date: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))

    estimated_cost: Mapped[Decimal | None] = mapped_column(Numeric(16, 2))
    tender_security: Mapped[Decimal | None] = mapped_column(Numeric(16, 2))

    location: Mapped[str | None] = mapped_column(String(200))
    lift_type: Mapped[str | None] = mapped_column(String(40))
    lift_capacity_kg: Mapped[int | None] = mapped_column(Integer)
    number_of_lifts: Mapped[int | None] = mapped_column(Integer)
    number_of_stops: Mapped[int | None] = mapped_column(Integer)
    speed_mps: Mapped[Decimal | None] = mapped_column(Numeric(5, 2))

    eligibility_requirements: Mapped[str | None] = mapped_column(Text)
    remarks: Mapped[str | None] = mapped_column(Text)

    status: Mapped[str] = mapped_column(
        String(30), nullable=False, default=DEFAULT_STATUS, index=True
    )

    assigned_employee_id: Mapped[int | None] = mapped_column(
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

    assigned_employee = relationship("User", foreign_keys=[assigned_employee_id])
    created_by = relationship("User", foreign_keys=[created_by_id])
    history = relationship(
        "TenderStatusHistory",
        back_populates="tender",
        order_by="TenderStatusHistory.changed_at.desc()",
        cascade="all, delete-orphan",
    )