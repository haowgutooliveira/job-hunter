from datetime import datetime
from typing import List, Optional

from sqlalchemy import JSON, DateTime, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base, utcnow


class Profile(Base):
    __tablename__ = "profile"

    id: Mapped[int] = mapped_column(primary_key=True)
    full_name: Mapped[str] = mapped_column(String(200))
    headline: Mapped[Optional[str]] = mapped_column(String(300), nullable=True)
    summary: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    skills: Mapped[List[str]] = mapped_column(JSON, default=list)
    years_experience: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    seniority: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)
    preferred_work_model: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)
    # Stored only in the local database; never put real values in versioned files.
    salary_expectation: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow, onupdate=utcnow)
