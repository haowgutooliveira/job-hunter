import logging
import threading
from typing import Optional, Tuple

import httpx
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.database import utcnow
from app.core.errors import NotFound, Unprocessable
from app.modules.company_sources.models import CompanySource
from app.modules.job_search.connectors import ashby, greenhouse, lever
from app.modules.job_search.connectors.base import ConnectorError
from app.modules.job_search.errors import SearchInProgress, SourceUnavailable
from app.modules.job_search.filters import matches
from app.modules.job_search.normalize import NormalizedJob, to_job_values
from app.modules.job_search.schemas import RunSearchRequest
from app.modules.job_search.urls import parse_job_url
from app.modules.jobs.models import Job

logger = logging.getLogger("jobhunter")

SEARCH_LOCK = threading.Lock()

_FETCHERS = {"GREENHOUSE": greenhouse.fetch_jobs, "LEVER": lever.fetch_jobs, "ASHBY": ashby.fetch_jobs}
_UPDATABLE = ("title", "description", "location", "work_model", "salary_min", "salary_max", "salary_currency", "posted_at")


def fetch_company(company: CompanySource, client: httpx.Client):
    return _FETCHERS[company.source](company.board_token, client)


def upsert_job(db: Session, values: dict) -> Tuple[Optional[Job], str]:
    """Retorna (job, 'new'|'updated'|'ignored'). Dedupe por (source, external_id) e por URL."""
    existing = db.scalar(select(Job).where(Job.source == values["source"], Job.external_id == values["external_id"]))
    if existing is None:
        existing = db.scalar(select(Job).where(Job.url == values["url"]))
    try:
        if existing is None:
            job = Job(**values)
            db.add(job)
            db.commit()
            return job, "new"
        changed = False
        for key in ("source", "external_id"):
            if getattr(existing, key) != values[key]:
                setattr(existing, key, values[key])
                changed = True
        for key in _UPDATABLE:
            new = values[key]
            if new is None or new == "UNKNOWN":
                continue  # informação ausente não apaga o que já existe
            if getattr(existing, key) != new:
                setattr(existing, key, new)
                changed = True
        if not changed:
            return existing, "ignored"
        db.commit()
        return existing, "updated"
    except IntegrityError:
        db.rollback()
        return None, "ignored"


def _search_company(db: Session, client: httpx.Client, company: CompanySource, data: RunSearchRequest) -> dict:
    result = {"company_source_id": company.id, "name": company.name, "status": "ok", "new": 0, "updated": 0, "ignored": 0}
    work_model = data.work_model.value if data.work_model else None
    try:
        jobs = fetch_company(company, client)
        for nj in jobs:
            if not matches(nj, data.keywords, data.location, work_model):
                continue
            _, outcome = upsert_job(db, to_job_values(nj, company.name))
            result[outcome] += 1
    except ConnectorError as exc:
        result.update(status="error", error=exc.message, error_kind=exc.kind)
    except Exception:  # uma empresa com problema não derruba a busca inteira
        logger.exception("Unexpected error searching %s", company.name)
        db.rollback()
        result.update(status="error", error="Erro inesperado ao buscar nesta empresa.", error_kind="UNEXPECTED")
    return result


def run_search(db: Session, client: httpx.Client, data: RunSearchRequest) -> dict:
    if not SEARCH_LOCK.acquire(blocking=False):
        raise SearchInProgress("A search is already running")
    try:
        started_at = utcnow()
        stmt = select(CompanySource).order_by(CompanySource.id)
        if data.company_source_ids is not None:
            found = {c.id: c for c in db.scalars(stmt.where(CompanySource.id.in_(data.company_source_ids))).all()}
            missing = set(data.company_source_ids) - set(found)
            if missing:
                raise NotFound("Company source not found: " + ", ".join(str(i) for i in sorted(missing)))
            companies = [c for c in found.values() if c.active]
        else:
            companies = list(db.scalars(stmt.where(CompanySource.active.is_(True))).all())
        results = [_search_company(db, client, c, data) for c in companies]
        totals = {
            "new": sum(r["new"] for r in results),
            "updated": sum(r["updated"] for r in results),
            "ignored": sum(r["ignored"] for r in results),
            "errors": sum(1 for r in results if r["status"] == "error"),
        }
        return {"started_at": started_at, "finished_at": utcnow(), "totals": totals, "companies": results}
    finally:
        SEARCH_LOCK.release()


def import_url(db: Session, client: httpx.Client, url: str) -> Tuple[Job, bool]:
    try:
        parsed = parse_job_url(url)
    except ValueError as exc:
        raise Unprocessable(str(exc))
    try:
        jobs = _FETCHERS[parsed.source](parsed.token, client)
    except ConnectorError as exc:
        if exc.kind == "NOT_FOUND":
            raise NotFound("Job board not found")
        raise SourceUnavailable(exc.message)
    nj: Optional[NormalizedJob] = next((j for j in jobs if j.external_id == parsed.external_id), None)
    if nj is None:
        raise NotFound("Job not found on this board")
    company = db.scalar(
        select(CompanySource).where(CompanySource.source == parsed.source, CompanySource.board_token == parsed.token)
    )
    name = company.name if company else parsed.token.replace("-", " ").replace("_", " ").title()
    job, outcome = upsert_job(db, to_job_values(nj, name))
    if job is None:
        raise NotFound("Job could not be saved")
    return job, outcome == "new"
