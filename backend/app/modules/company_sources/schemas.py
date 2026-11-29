from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.core.enums import JobSource

SEARCHABLE_SOURCES = {JobSource.GREENHOUSE, JobSource.LEVER, JobSource.ASHBY}
TOKEN_PATTERN = r"^[A-Za-z0-9_-]{1,100}$"


class _Fields(BaseModel):
    @field_validator("name", check_fields=False)
    @classmethod
    def _name(cls, v):
        if v is None:
            return v
        v = v.strip()
        if not v:
            raise ValueError("must not be blank")
        return v

    @field_validator("source", check_fields=False)
    @classmethod
    def _source(cls, v):
        if v is not None and v not in SEARCHABLE_SOURCES:
            raise ValueError("source must be GREENHOUSE, LEVER or ASHBY")
        return v


class CompanySourceCreate(_Fields):
    name: str = Field(max_length=200)
    source: JobSource
    board_token: str = Field(pattern=TOKEN_PATTERN)
    active: bool = True


class CompanySourceUpdate(_Fields):
    name: Optional[str] = Field(default=None, max_length=200)
    source: Optional[JobSource] = None
    board_token: Optional[str] = Field(default=None, pattern=TOKEN_PATTERN)
    active: Optional[bool] = None


class CompanySourceOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    source: JobSource
    board_token: str
    active: bool
    created_at: datetime
    updated_at: datetime


class CompanySourceList(BaseModel):
    items: List[CompanySourceOut]
    total: int
