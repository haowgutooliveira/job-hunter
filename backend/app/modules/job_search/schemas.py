from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, Field

from app.core.enums import WorkModel


class RunSearchRequest(BaseModel):
    company_source_ids: Optional[List[int]] = None
    keywords: Optional[List[str]] = Field(default=None, max_length=20)
    location: Optional[str] = Field(default=None, max_length=200)
    work_model: Optional[WorkModel] = None


class CompanyResult(BaseModel):
    company_source_id: int
    name: str
    status: str
    new: int = 0
    updated: int = 0
    ignored: int = 0
    error: Optional[str] = None
    error_kind: Optional[str] = None


class Totals(BaseModel):
    new: int = 0
    updated: int = 0
    ignored: int = 0
    errors: int = 0


class RunSearchResponse(BaseModel):
    started_at: datetime
    finished_at: datetime
    totals: Totals
    companies: List[CompanyResult]


class ImportUrlRequest(BaseModel):
    url: str = Field(max_length=2000)
