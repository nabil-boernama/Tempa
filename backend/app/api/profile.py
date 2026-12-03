from datetime import date
from typing import Literal

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, ConfigDict, Field, field_validator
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
    career_interest: str = Field(default="", max_length=300)
    six_month_goal: str = Field(default="", max_length=1000)
    phone: str = Field(default="", max_length=30, pattern=r"^(\+?[0-9][0-9 -]{6,28})?$")
    birth_date: date | None = None
    location: str = Field(default="", max_length=120)
    job_type: str = Field(default="", max_length=40)
    industry: str = Field(default="", max_length=120)
    preferred_location: str = Field(default="", max_length=120)
    work_modes: list[Literal["Office", "Hybrid", "Remote"]] = Field(default_factory=list)

    @field_validator("birth_date")
    @classmethod
    def plausible_birth_date(cls, value: date | None) -> date | None:
        if value is not None and not date(1940, 1, 1) <= value <= date.today():
            raise ValueError("Tanggal lahir tidak valid.")
        return value

    @field_validator("work_modes")
    @classmethod
    def unique_modes(cls, value: list[str]) -> list[str]:
        return list(dict.fromkeys(value))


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
