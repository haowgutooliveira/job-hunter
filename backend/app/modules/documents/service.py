import os
import uuid
from typing import Optional

from fastapi import UploadFile
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.config import Settings
from app.core.errors import NotFound, PayloadTooLarge, Unprocessable, UnsupportedMediaType
from app.modules.applications.models import Application
from app.modules.documents.models import Document

ALLOWED_EXTENSIONS = {"pdf", "docx", "md", "txt"}


def sanitize_name(name: Optional[str]) -> str:
    base = os.path.basename((name or "").replace("\\", "/"))
    return base.replace("..", "").strip()


def get_document(db: Session, doc_id: int) -> Document:
    doc = db.get(Document, doc_id)
    if doc is None:
        raise NotFound("Document not found")
    return doc


def _check_application(db: Session, application_id: Optional[int]):
    if application_id is not None and db.get(Application, application_id) is None:
        raise NotFound("Application not found")


def file_path(settings: Settings, doc: Document) -> str:
    return os.path.join(settings.documents_dir, doc.stored_name)


async def create_document(
    db: Session, settings: Settings, file: UploadFile, kind: str, application_id: Optional[int]
) -> Document:
    name = sanitize_name(file.filename)
    ext = name.rsplit(".", 1)[-1].lower() if "." in name else ""
    if ext not in ALLOWED_EXTENSIONS:
        raise UnsupportedMediaType("Allowed file types: " + ", ".join(sorted(ALLOWED_EXTENSIONS)))
    _check_application(db, application_id)

    max_bytes = settings.max_upload_mb * 1024 * 1024
    content = await file.read(max_bytes + 1)
    if len(content) > max_bytes:
        raise PayloadTooLarge("File exceeds %d MB" % settings.max_upload_mb)
    if not content:
        raise Unprocessable("File is empty")

    stored = "%s.%s" % (uuid.uuid4().hex, ext)
    os.makedirs(settings.documents_dir, exist_ok=True)
    path = os.path.join(settings.documents_dir, stored)
    with open(path, "wb") as fh:
        fh.write(content)
    doc = Document(
        original_name=name,
        stored_name=stored,
        kind=kind,
        mime_type=file.content_type,
        size_bytes=len(content),
        application_id=application_id,
    )
    db.add(doc)
    try:
        db.commit()
    except Exception:
        db.rollback()
        os.remove(path)
        raise
    return doc


def update_document(db: Session, doc_id: int, fields: dict) -> Document:
    doc = get_document(db, doc_id)
    if "application_id" in fields:
        _check_application(db, fields["application_id"])
        doc.application_id = fields["application_id"]
    if fields.get("kind") is not None:
        doc.kind = fields["kind"].value
    db.commit()
    return doc


def delete_document(db: Session, settings: Settings, doc_id: int) -> None:
    doc = get_document(db, doc_id)
    path = file_path(settings, doc)
    db.delete(doc)
    db.commit()
    try:
        os.remove(path)
    except FileNotFoundError:
        pass


def list_documents(db: Session, limit: int, offset: int, kind: Optional[str], application_id: Optional[int]):
    stmt = select(Document)
    if kind:
        stmt = stmt.where(Document.kind == kind)
    if application_id is not None:
        stmt = stmt.where(Document.application_id == application_id)
    total = db.scalar(select(func.count()).select_from(stmt.subquery()))
    items = db.scalars(stmt.order_by(Document.created_at.desc(), Document.id.desc()).limit(limit).offset(offset)).all()
    return {"items": items, "total": total}
