from datetime import date, datetime, timedelta, timezone
from typing import Literal

from fastapi import APIRouter
from pydantic import BaseModel, HttpUrl
from sqlalchemy import select

from app.db import Db
from app.models import CuratedJob

router = APIRouter(prefix="/jobs", tags=["lowongan"])
jakarta_timezone = timezone(timedelta(hours=7), "WIB")


class JobListing(BaseModel):
    id: str
    title: str
    organization: str
    unit: str
    location: str
    description: str
    skill_tags: list[str]
    skill_basis: Literal["curator", "posting"]
    application_opens: date
    application_deadline: date
    source_url: HttpUrl
    verified_on: date


def jakarta_today() -> date:
    return datetime.now(jakarta_timezone).date()


@router.get("", response_model=list[JobListing])
def list_jobs(db: Db, include_archived: bool = False) -> list[CuratedJob]:
    query = (
        select(CuratedJob)
        .where(CuratedJob.active)
        .order_by(CuratedJob.application_deadline.desc(), CuratedJob.id)
    )
    if not include_archived:
        today = jakarta_today()
        query = query.where(
            CuratedJob.application_opens <= today,
            CuratedJob.application_deadline >= today,
        )
    return list(db.scalars(query))
