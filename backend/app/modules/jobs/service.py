from typing import Optional

from sqlalchemy import func, or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.errors import Conflict, NotFound
from app.modules.applications.models import Application
from app.modules.jobs.models import Job
from app.modules.jobs.schemas import JobCreate, JobUpdate


def _enum_value(v):
    return getattr(v, "value", v)


def get_job(db: Session, job_id: int) -> Job:
    job = db.get(Job, job_id)
    if job is None:
        raise NotFound("Job not found")
    return job


def _commit(db: Session):
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise Conflict("Job already exists (same URL or source/external_id)")


def create_job(db: Session, data: JobCreate) -> Job:
    values = {k: _enum_value(v) for k, v in data.model_dump().items()}
    job = Job(**values)
    db.add(job)
    _commit(db)
    return job


def update_job(db: Session, job_id: int, data: JobUpdate) -> Job:
    job = get_job(db, job_id)
    for key, value in data.model_dump(exclude_unset=True).items():
        if value is None and key in ("title", "company", "url", "source", "work_model"):
            continue
        setattr(job, key, _enum_value(value))
    _commit(db)
    return job


def delete_job(db: Session, job_id: int) -> None:
    job = get_job(db, job_id)
    has_app = db.scalar(select(func.count()).select_from(Application).where(Application.job_id == job_id))
    if has_app:
        raise Conflict("Job has an application; delete the application first")
    db.delete(job)
    db.commit()


def list_jobs(db: Session, limit: int, offset: int, source: Optional[str], company: Optional[str], q: Optional[str]):
    stmt = select(Job)
    if source:
        stmt = stmt.where(Job.source == source)
    if company:
        stmt = stmt.where(func.lower(Job.company) == company.lower())
    if q:
        like = "%" + q.lower() + "%"
        stmt = stmt.where(
            or_(
                func.lower(Job.title).like(like),
                func.lower(Job.company).like(like),
                func.lower(func.coalesce(Job.description, "")).like(like),
            )
        )
    total = db.scalar(select(func.count()).select_from(stmt.subquery()))
    items = db.scalars(stmt.order_by(Job.created_at.desc(), Job.id.desc()).limit(limit).offset(offset)).all()
    return {"items": items, "total": total}
