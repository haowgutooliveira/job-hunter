from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.errors import NotFound
from app.modules.profile.models import Profile
from app.modules.profile.schemas import ProfileIn, ProfileOut

router = APIRouter(prefix="/profile", tags=["profile"])


@router.get("", response_model=ProfileOut)
def get_profile(db: Session = Depends(get_db)):
    profile = db.scalars(select(Profile).order_by(Profile.id).limit(1)).first()
    if profile is None:
        raise NotFound("Profile not found")
    return profile


@router.put("", response_model=ProfileOut)
def put_profile(data: ProfileIn, db: Session = Depends(get_db)):
    profile = db.scalars(select(Profile).order_by(Profile.id).limit(1)).first()
    values = {k: getattr(v, "value", v) for k, v in data.model_dump().items()}
    if profile is None:
        profile = Profile(**values)
        db.add(profile)
    else:
        for key, value in values.items():
            setattr(profile, key, value)
    db.commit()
    return profile
