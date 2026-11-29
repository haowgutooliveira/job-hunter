from fastapi import APIRouter, Depends, Response
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.pagination import Page
from app.modules.company_sources import service
from app.modules.company_sources.schemas import (
    CompanySourceCreate,
    CompanySourceList,
    CompanySourceOut,
    CompanySourceUpdate,
)

router = APIRouter(prefix="/company-sources", tags=["company-sources"])


@router.post("", response_model=CompanySourceOut, status_code=201)
def create_company_source(data: CompanySourceCreate, db: Session = Depends(get_db)):
    return service.create_company_source(db, data)


@router.get("", response_model=CompanySourceList)
def list_company_sources(page: Page = Depends(), db: Session = Depends(get_db)):
    return service.list_company_sources(db, page.limit, page.offset)


@router.patch("/{company_id}", response_model=CompanySourceOut)
def update_company_source(company_id: int, data: CompanySourceUpdate, db: Session = Depends(get_db)):
    return service.update_company_source(db, company_id, data)


@router.delete("/{company_id}", status_code=204)
def delete_company_source(company_id: int, db: Session = Depends(get_db)):
    service.delete_company_source(db, company_id)
    return Response(status_code=204)
