from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, ConfigDict

from app.core.enums import DocumentKind


class DocumentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    original_name: str
    kind: DocumentKind
    mime_type: Optional[str]
    size_bytes: int
    application_id: Optional[int]
    created_at: datetime


class DocumentUpdate(BaseModel):
    kind: Optional[DocumentKind] = None
    application_id: Optional[int] = None


class DocumentList(BaseModel):
    items: List[DocumentOut]
    total: int
