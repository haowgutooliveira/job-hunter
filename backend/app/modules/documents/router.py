import os
from typing import Optional

from fastapi import APIRouter, Depends, File, Form, Response, UploadFile
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.core.database import get_db
from app.core.enums import DocumentKind
from app.core.errors import NotFound
from app.core.pagination import Page
from app.modules.documents import service
from app.modules.documents.schemas import DocumentList, DocumentOut, DocumentUpdate

router = APIRouter(prefix="/documents", tags=["documents"])


@router.post("", response_model=DocumentOut, status_code=201)
async def upload_document(
    file: UploadFile = File(...),
    kind: DocumentKind = Form(DocumentKind.OTHER),
    application_id: Optional[int] = Form(None),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
):
    return await service.create_document(db, settings, file, kind.value, application_id)


@router.get("", response_model=DocumentList)
def list_documents(
    page: Page = Depends(),
    kind: Optional[DocumentKind] = None,
    application_id: Optional[int] = None,
    db: Session = Depends(get_db),
):
    return service.list_documents(db, page.limit, page.offset, kind.value if kind else None, application_id)


@router.get("/{doc_id}", response_model=DocumentOut)
def get_document(doc_id: int, db: Session = Depends(get_db)):
    return service.get_document(db, doc_id)


@router.get("/{doc_id}/download")
def download_document(doc_id: int, db: Session = Depends(get_db), settings: Settings = Depends(get_settings)):
    doc = service.get_document(db, doc_id)
    path = service.file_path(settings, doc)
    if not os.path.exists(path):
        raise NotFound("File missing on disk")
    return FileResponse(path, filename=doc.original_name, media_type=doc.mime_type or "application/octet-stream")


@router.patch("/{doc_id}", response_model=DocumentOut)
def update_document(doc_id: int, data: DocumentUpdate, db: Session = Depends(get_db)):
    fields = {k: getattr(data, k) for k in data.model_fields_set}
    return service.update_document(db, doc_id, fields)


@router.delete("/{doc_id}", status_code=204)
def delete_document(doc_id: int, db: Session = Depends(get_db), settings: Settings = Depends(get_settings)):
    service.delete_document(db, settings, doc_id)
    return Response(status_code=204)
