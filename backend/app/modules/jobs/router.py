from typing import Optional

from fastapi import APIRouter, Depends, Response
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.enums import JobSource
from app.core.pagination import Page
from app.modules.jobs import service
from app.modules.jobs.schemas import (
    DuplicatesCheck, DuplicatesOut, JobCreate, JobList, JobOut, JobUpdate, ParseOut, ParseRequest,
)

router = APIRouter(prefix="/jobs", tags=["jobs"])


@router.post("", response_model=JobOut, status_code=201)
def create_job(data: JobCreate, db: Session = Depends(get_db)):
    return service.create_job(db, data)


@router.post("/parse", response_model=ParseOut)
def parse_job(data: ParseRequest, db: Session = Depends(get_db)):
    return service.parse_job(db, data)


@router.post("/check-duplicates", response_model=DuplicatesOut)
def check_duplicates(data: DuplicatesCheck, db: Session = Depends(get_db)):
    return service.check_duplicates(db, data)


@router.get("", response_model=JobList)
def list_jobs(
    page: Page = Depends(),
    source: Optional[JobSource] = None,
    company: Optional[str] = None,
    q: Optional[str] = None,
    db: Session = Depends(get_db),
):
    return service.list_jobs(db, page.limit, page.offset, source.value if source else None, company, q)


@router.get("/{job_id}", response_model=JobOut)
def get_job(job_id: int, db: Session = Depends(get_db)):
    return service.get_job(db, job_id)


@router.patch("/{job_id}", response_model=JobOut)
def update_job(job_id: int, data: JobUpdate, db: Session = Depends(get_db)):
    return service.update_job(db, job_id, data)


@router.delete("/{job_id}", status_code=204)
def delete_job(job_id: int, db: Session = Depends(get_db)):
    service.delete_job(db, job_id)
    return Response(status_code=204)
