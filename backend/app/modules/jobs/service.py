from typing import Optional

from sqlalchemy import func, or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.errors import Conflict, NotFound
from app.modules.applications.models import Application
from app.modules.jobs.models import Job
from app.core.enums import JobSource
from app.modules.jobs import page_reader
from app.modules.jobs.duplicates import find_duplicates
from app.modules.jobs.schemas import DuplicatesCheck, JobCreate, JobUpdate, ParseRequest
from app.modules.jobs.text_parser import parse_job_text
from app.modules.jobs.urls import detect_source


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


def check_duplicates(db: Session, data: DuplicatesCheck) -> dict:
    found = find_duplicates(
        db, title=data.title, company=data.company, url=data.url,
        source=data.source, external_id=data.external_id,
    )
    return {"exact": found.exact, "similar": found.similar}


def _fill_from_page(fields: dict, page: dict, missing: list) -> None:
    """O texto colado pelo usuário tem prioridade; a página só preenche o que faltou."""
    def done(key):
        if key in missing:
            missing.remove(key)

    for key in ("title", "company", "location", "description"):
        if not fields[key] and page[key]:
            fields[key] = page[key]
            done(key)
    if fields["work_model"] == "UNKNOWN" and page["work_model"] != "UNKNOWN":
        fields["work_model"] = page["work_model"]
        done("work_model")
    if fields["salary_min"] is None and fields["salary_max"] is None and (
        page["salary_min"] is not None or page["salary_max"] is not None
    ):
        for key in ("salary_min", "salary_max", "salary_currency"):
            fields[key] = page[key]
        done("salary")


def parse_job(db: Session, data: ParseRequest) -> dict:
    """Extrai campos de texto e/ou URL sem gravar nada e sem acessar a rede."""
    text = data.text.strip() if data.text else ""
    parsed = parse_job_text(text) if text else None

    raw_url = data.url or (parsed.url if parsed else None)
    info = None
    if raw_url:
        try:
            info = detect_source(raw_url)
        except ValueError:
            info = None  # URL solta no texto que não é válida: apenas ignora
    url = info.url if info else None
    source = info.source if info else JobSource.MANUAL
    external_id = info.external_id if info else None

    if parsed:
        fields = parsed._asdict()
        missing = [m for m in parsed.missing if m != "url" or not url]
    else:
        fields = dict(
            title=None, company=None, location=None, work_model="UNKNOWN",
            salary_min=None, salary_max=None, salary_currency=None, description=None,
        )
        missing = ["title", "company", "location", "work_model", "salary"]
    if not url and "url" not in missing:
        missing.append("url")

    page_status = "not_requested"
    if data.fetch:
        if not url:
            page_status = "no_url"
        else:
            result = page_reader.read_page(url, source)
            page_status = result.status
            if result.fields:
                _fill_from_page(fields, result.fields, missing)

    dup = find_duplicates(
        db, title=fields["title"], company=fields["company"], url=url,
        source=source, external_id=external_id,
    )
    return {
        "title": fields["title"], "company": fields["company"], "location": fields["location"],
        "work_model": fields["work_model"], "salary_min": fields["salary_min"],
        "salary_max": fields["salary_max"], "salary_currency": fields["salary_currency"],
        "url": url, "source": source, "external_id": external_id,
        "description": fields["description"] or None, "missing": missing,
        "page_status": page_status,
        "duplicates": {"exact": dup.exact, "similar": dup.similar},
    }
