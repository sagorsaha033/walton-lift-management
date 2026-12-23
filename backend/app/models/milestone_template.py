from sqlalchemy import Integer, Numeric, String
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class MilestoneTemplate(Base):
    __tablename__ = "milestone_templates"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(120), nullable=False, unique=True)
    position: Mapped[int] = mapped_column(Integer, nullable=False, index=True)
    weight: Mapped[float] = mapped_column(Numeric(6, 2), nullable=False)