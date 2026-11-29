import json
from typing import Any, Dict

from fastapi import APIRouter, Depends, Path
from pydantic import BaseModel, field_validator
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.modules.app_settings.models import AppSetting

router = APIRouter(prefix="/settings", tags=["settings"])

MAX_VALUE_CHARS = 10_000


class SettingIn(BaseModel):
    value: Any

    @field_validator("value")
    @classmethod
    def _small(cls, v):
        if len(json.dumps(v)) > MAX_VALUE_CHARS:
            raise ValueError("value too large")
        return v


class SettingsOut(BaseModel):
    values: Dict[str, Any]


@router.get("", response_model=SettingsOut)
def list_settings(db: Session = Depends(get_db)):
    rows = db.scalars(select(AppSetting).order_by(AppSetting.key)).all()
    return {"values": {r.key: r.value for r in rows}}


@router.put("/{key}", response_model=SettingsOut)
def put_setting(
    data: SettingIn,
    key: str = Path(min_length=1, max_length=64, pattern=r"^[a-z0-9_.-]+$"),
    db: Session = Depends(get_db),
):
    row = db.get(AppSetting, key)
    if row is None:
        db.add(AppSetting(key=key, value=data.value))
    else:
        row.value = data.value
    db.commit()
    rows = db.scalars(select(AppSetting).order_by(AppSetting.key)).all()
    return {"values": {r.key: r.value for r in rows}}
