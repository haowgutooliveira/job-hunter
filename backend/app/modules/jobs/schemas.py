from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from app.core.enums import JobSource, WorkModel
from app.modules.jobs.text_parser import MAX_TEXT_LENGTH
from app.modules.jobs.urls import normalize_url


class _JobFields(BaseModel):
    @field_validator("title", "company", "location", "external_id", check_fields=False)
    @classmethod
    def _strip(cls, v):
        if v is None:
            return v
        v = v.strip()
        return v

    @field_validator("title", "company", check_fields=False)
    @classmethod
    def _not_blank(cls, v):
        if v is not None and not v:
            raise ValueError("must not be blank")
        return v

    @field_validator("url", check_fields=False)
    @classmethod
    def _normalize(cls, v):
        return normalize_url(v) if v is not None else v

    @model_validator(mode="after")
    def _salary_range(self):
        lo, hi = getattr(self, "salary_min", None), getattr(self, "salary_max", None)
        if lo is not None and hi is not None and lo > hi:
            raise ValueError("salary_min must be <= salary_max")
        return self


class JobCreate(_JobFields):
    title: str = Field(max_length=300)
    company: str = Field(max_length=200)
    url: str = Field(max_length=2000)
    source: JobSource = JobSource.MANUAL
    external_id: Optional[str] = Field(default=None, max_length=200)
    location: Optional[str] = Field(default=None, max_length=200)
    work_model: WorkModel = WorkModel.UNKNOWN
    description: Optional[str] = None
    salary_min: Optional[int] = Field(default=None, ge=0)
    salary_max: Optional[int] = Field(default=None, ge=0)
    salary_currency: Optional[str] = Field(default=None, min_length=3, max_length=3)
    posted_at: Optional[datetime] = None


class JobUpdate(_JobFields):
    title: Optional[str] = Field(default=None, max_length=300)
    company: Optional[str] = Field(default=None, max_length=200)
    url: Optional[str] = Field(default=None, max_length=2000)
    source: Optional[JobSource] = None
    external_id: Optional[str] = Field(default=None, max_length=200)
    location: Optional[str] = Field(default=None, max_length=200)
    work_model: Optional[WorkModel] = None
    description: Optional[str] = None
    salary_min: Optional[int] = Field(default=None, ge=0)
    salary_max: Optional[int] = Field(default=None, ge=0)
    salary_currency: Optional[str] = Field(default=None, min_length=3, max_length=3)
    posted_at: Optional[datetime] = None


class JobOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    company: str
    url: str
    source: JobSource
    external_id: Optional[str]
    location: Optional[str]
    work_model: WorkModel
    description: Optional[str]
    salary_min: Optional[int]
    salary_max: Optional[int]
    salary_currency: Optional[str]
    posted_at: Optional[datetime]
    created_at: datetime
    updated_at: datetime


class JobList(BaseModel):
    items: List[JobOut]
    total: int


class _UrlChecked(BaseModel):
    @field_validator("url", check_fields=False)
    @classmethod
    def _valid_url(cls, v):
        if v is None or not v.strip():
            return None
        return normalize_url(v)


class ParseRequest(_UrlChecked):
    text: Optional[str] = Field(default=None, max_length=MAX_TEXT_LENGTH)
    url: Optional[str] = Field(default=None, max_length=2000)
    fetch: bool = False  # ler a página pública da URL (somente sob demanda)

    @model_validator(mode="after")
    def _at_least_one(self):
        if not (self.text and self.text.strip()) and not self.url:
            raise ValueError("informe text ou url")
        return self


class DuplicatesCheck(_UrlChecked):
    title: Optional[str] = Field(default=None, max_length=300)
    company: Optional[str] = Field(default=None, max_length=200)
    url: Optional[str] = Field(default=None, max_length=2000)
    source: Optional[JobSource] = None
    external_id: Optional[str] = Field(default=None, max_length=200)

    @model_validator(mode="after")
    def _any_field(self):
        if not any((self.title, self.company, self.url, self.external_id)):
            raise ValueError("informe ao menos um campo")
        return self


class DuplicatesOut(BaseModel):
    exact: Optional[JobOut] = None
    similar: List[JobOut] = []


class ParseOut(BaseModel):
    title: Optional[str]
    company: Optional[str]
    location: Optional[str]
    work_model: WorkModel
    salary_min: Optional[int]
    salary_max: Optional[int]
    salary_currency: Optional[str]
    url: Optional[str]
    source: JobSource
    external_id: Optional[str]
    description: Optional[str]
    missing: List[str]
    page_status: str = "not_requested"
    duplicates: DuplicatesOut
