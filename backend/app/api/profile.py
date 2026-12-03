from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy.exc import IntegrityError

from app.api.auth import CurrentUser
from app.db import Db
from app.models import Profile

router = APIRouter(prefix="/profile", tags=["profile"])


class ProfileData(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    name: str = Field(min_length=1, max_length=120)
    campus: str = Field(min_length=1, max_length=180)
    major: str = Field(min_length=1, max_length=180)
    semester: int = Field(ge=0, le=20)
    career_interest: str = Field(max_length=300)
    six_month_goal: str = Field(max_length=1000)


@router.get("", response_model=ProfileData)
def get_profile(user: CurrentUser, db: Db) -> Profile:
    profile = db.get(Profile, user.id)
    if profile is None:
        raise HTTPException(404, "Profil belum diisi.")
    return profile


@router.put("", response_model=ProfileData)
def save_profile(data: ProfileData, user: CurrentUser, db: Db) -> Profile:
    fields = data.model_dump()
    profile = db.get(Profile, user.id)
    if profile is None:
        profile = Profile(user_id=user.id, **fields)
        db.add(profile)
        try:
            db.commit()
        except IntegrityError:
            db.rollback()
            profile = db.get(Profile, user.id)
            if profile is None:
                raise
        else:
            return profile
    for name, value in fields.items():
        setattr(profile, name, value)
    db.commit()
    return profile
