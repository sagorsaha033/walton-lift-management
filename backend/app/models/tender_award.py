from datetime import date, datetime
from decimal import Decimal

from sqlalchemy import Date, DateTime, ForeignKey, Integer, Numeric, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base


class TenderAward(Base):
    __tablename__ = "tender_awards"

    id: Mapped[int] = mapped_column(primary_key=True)
    # unique=True means one award per tender. RESTRICT blocks deleting a tender that has one.
    tender_id: Mapped[int] = mapped_column(
        ForeignKey("tenders.id", ondelete="RESTRICT"), nullable=False, unique=True
    )
    award_reference_number: Mapped[str] = mapped_column(String(100), nullable=False, unique=True)
    award_date: Mapped[date] = mapped_column(Date, nullable=False, index=True)
    work_order_number: Mapped[str | None] = mapped_column(String(100), unique=True)
    work_order_date: Mapped[date | None] = mapped_column(Date)
    work_order_value: Mapped[Decimal | None] = mapped_column(Numeric(16, 2))
    awarded_lift_quantity: Mapped[int | None] = mapped_column(Integer)
    project_duration_days: Mapped[int | None] = mapped_column(Integer)
    remarks: Mapped[str | None] = mapped_column(Text)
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

    tender = relationship("Tender")
    created_by = relationship("User")