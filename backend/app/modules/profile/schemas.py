from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.core.enums import Seniority, WorkModel


class ProfileIn(BaseModel):
    full_name: str = Field(max_length=200)
    headline: Optional[str] = Field(default=None, max_length=300)
    summary: Optional[str] = None
    skills: List[str] = Field(default_factory=list, max_length=200)
    years_experience: Optional[int] = Field(default=None, ge=0, le=80)
    seniority: Optional[Seniority] = None
    preferred_work_model: Optional[WorkModel] = None
    salary_expectation: Optional[int] = Field(default=None, ge=0)

    @field_validator("full_name")
    @classmethod
    def _not_blank(cls, v):
        v = v.strip()
        if not v:
            raise ValueError("must not be blank")
        return v

    @field_validator("skills")
    @classmethod
    def _clean_skills(cls, v):
        return [s.strip() for s in v if s and s.strip()]


class ProfileOut(ProfileIn):
    model_config = ConfigDict(from_attributes=True)

    id: int
    updated_at: datetime
