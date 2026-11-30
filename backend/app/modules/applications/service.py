from typing import Optional

from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.database import utcnow
from app.core.errors import Conflict, NotFound
from app.modules.applications.models import Application, StatusHistory
from app.modules.applications.schemas import ApplicationCreate, ApplicationUpdate, StatusChange
from app.modules.jobs.models import Job


def get_application(db: Session, app_id: int) -> Application:
    application = db.get(Application, app_id)
    if application is None:
        raise NotFound("Application not found")
    return application


def create_application(db: Session, data: ApplicationCreate) -> Application:
    if db.get(Job, data.job_id) is None:
        raise NotFound("Job not found")
    application = Application(job_id=data.job_id, notes=data.notes, status="DISCOVERED")
    db.add(application)
    try:
        db.flush()
        db.add(StatusHistory(application_id=application.id, from_status=None, to_status="DISCOVERED"))
        db.commit()
    except IntegrityError:
        db.rollback()
        raise Conflict("This job already has an application")
    return application


def update_application(db: Session, app_id: int, data: ApplicationUpdate) -> Application:
    application = get_application(db, app_id)
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(application, key, value)
    db.commit()
    return application


def change_status(db: Session, app_id: int, data: StatusChange) -> Application:
    application = get_application(db, app_id)
    new = data.status.value
    db.add(StatusHistory(application_id=app_id, from_status=application.status, to_status=new, note=data.note,
                         external_ref=data.external_ref))
    application.status = new
    if new == "APPLIED" and application.applied_at is None:
        application.applied_at = utcnow()
    db.commit()
    return application


def processed_refs(db: Session) -> dict:
    rows = db.scalars(
        select(StatusHistory.external_ref).where(StatusHistory.external_ref.is_not(None)).distinct()
    ).all()
    return {"refs": sorted(rows)}


def get_history(db: Session, app_id: int):
    get_application(db, app_id)
    return db.scalars(
        select(StatusHistory).where(StatusHistory.application_id == app_id).order_by(StatusHistory.id)
    ).all()


def delete_application(db: Session, app_id: int) -> None:
    application = get_application(db, app_id)
    db.delete(application)  # history cascades and documents are set NULL by the database
    db.commit()


def list_applications(db: Session, limit: int, offset: int, status: Optional[str], job_id: Optional[int]):
    stmt = select(Application)
    if status:
        stmt = stmt.where(Application.status == status)
    if job_id is not None:
        stmt = stmt.where(Application.job_id == job_id)
    total = db.scalar(select(func.count()).select_from(stmt.subquery()))
    items = db.scalars(stmt.order_by(Application.created_at.desc(), Application.id.desc()).limit(limit).offset(offset)).all()
    return {"items": items, "total": total}
