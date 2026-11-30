from typing import List, Optional

from fastapi import APIRouter, Depends, Response
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.enums import ApplicationStatus
from app.core.pagination import Page
from app.modules.applications import service
from app.modules.applications.schemas import (
    ApplicationCreate,
    ApplicationList,
    ApplicationOut,
    ApplicationUpdate,
    HistoryOut,
    ProcessedRefs,
    StatusChange,
)

router = APIRouter(prefix="/applications", tags=["applications"])


@router.post("", response_model=ApplicationOut, status_code=201)
def create_application(data: ApplicationCreate, db: Session = Depends(get_db)):
    return service.create_application(db, data)


@router.get("", response_model=ApplicationList)
def list_applications(
    page: Page = Depends(),
    status: Optional[ApplicationStatus] = None,
    job_id: Optional[int] = None,
    db: Session = Depends(get_db),
):
    return service.list_applications(db, page.limit, page.offset, status.value if status else None, job_id)


@router.get("/processed-refs", response_model=ProcessedRefs)
def processed_refs(db: Session = Depends(get_db)):
    return service.processed_refs(db)


@router.get("/{app_id}", response_model=ApplicationOut)
def get_application(app_id: int, db: Session = Depends(get_db)):
    return service.get_application(db, app_id)


@router.patch("/{app_id}", response_model=ApplicationOut)
def update_application(app_id: int, data: ApplicationUpdate, db: Session = Depends(get_db)):
    return service.update_application(db, app_id, data)


@router.post("/{app_id}/status", response_model=ApplicationOut)
def change_status(app_id: int, data: StatusChange, db: Session = Depends(get_db)):
    return service.change_status(db, app_id, data)


@router.get("/{app_id}/history", response_model=List[HistoryOut])
def get_history(app_id: int, db: Session = Depends(get_db)):
    return service.get_history(db, app_id)


@router.delete("/{app_id}", status_code=204)
def delete_application(app_id: int, db: Session = Depends(get_db)):
    service.delete_application(db, app_id)
    return Response(status_code=204)
