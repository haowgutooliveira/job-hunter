from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.errors import Conflict, NotFound
from app.modules.company_sources.models import CompanySource
from app.modules.company_sources.schemas import CompanySourceCreate, CompanySourceUpdate


def _enum_value(v):
    return getattr(v, "value", v)


def _commit(db: Session):
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise Conflict("Company source already exists (same source and board token)")


def get_company_source(db: Session, company_id: int) -> CompanySource:
    company = db.get(CompanySource, company_id)
    if company is None:
        raise NotFound("Company source not found")
    return company


def create_company_source(db: Session, data: CompanySourceCreate) -> CompanySource:
    company = CompanySource(**{k: _enum_value(v) for k, v in data.model_dump().items()})
    db.add(company)
    _commit(db)
    return company


def update_company_source(db: Session, company_id: int, data: CompanySourceUpdate) -> CompanySource:
    company = get_company_source(db, company_id)
    for key, value in data.model_dump(exclude_unset=True).items():
        if value is None:
            continue
        setattr(company, key, _enum_value(value))
    _commit(db)
    return company


def delete_company_source(db: Session, company_id: int) -> None:
    db.delete(get_company_source(db, company_id))
    db.commit()


def list_company_sources(db: Session, limit: int, offset: int):
    total = db.scalar(select(func.count()).select_from(CompanySource))
    items = db.scalars(select(CompanySource).order_by(CompanySource.id).limit(limit).offset(offset)).all()
    return {"items": items, "total": total}
