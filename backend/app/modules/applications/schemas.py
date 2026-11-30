from datetime import date, datetime
from typing import List, Optional

from pydantic import BaseModel, ConfigDict, Field

from app.core.enums import ApplicationStatus


class ApplicationCreate(BaseModel):
    job_id: int
    notes: Optional[str] = None


class ApplicationUpdate(BaseModel):
    notes: Optional[str] = None
    follow_up_date: Optional[date] = None


class StatusChange(BaseModel):
    status: ApplicationStatus
    note: Optional[str] = None
    external_ref: Optional[str] = Field(default=None, max_length=200)


class ApplicationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    job_id: int
    status: ApplicationStatus
    notes: Optional[str]
    applied_at: Optional[datetime]
    follow_up_date: Optional[date]
    created_at: datetime
    updated_at: datetime


class ApplicationList(BaseModel):
    items: List[ApplicationOut]
    total: int


class HistoryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    from_status: Optional[ApplicationStatus]
    to_status: ApplicationStatus
    note: Optional[str]
    external_ref: Optional[str] = None
    changed_at: datetime


class ProcessedRefs(BaseModel):
    refs: List[str]
