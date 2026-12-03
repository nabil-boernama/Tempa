"""Panel kurasi lowongan untuk admin (FR-9)."""

from datetime import date
from typing import Annotated, Literal
from uuid import uuid4

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, ConfigDict, Field, HttpUrl, StringConstraints, model_validator
from sqlalchemy import select

from app.api.auth import CurrentAdmin
from app.api.jobs import EmploymentType, WorkMode
from app.audit import jsonable, record
from app.db import Db
from app.models import CuratedJob

router = APIRouter(prefix="/admin/jobs", tags=["admin"])

SkillTag = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)]


class JobInput(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    title: str = Field(min_length=1, max_length=200)
    organization: str = Field(min_length=1, max_length=180)
    unit: str = Field(default="", max_length=240)
    location: str = Field(min_length=1, max_length=120)
    description: str = Field(min_length=1, max_length=5000)
    skill_tags: list[SkillTag] = Field(min_length=1, max_length=30)
    skill_basis: Literal["curator", "posting"]
    application_opens: date
    application_deadline: date
    source_url: HttpUrl
    verified_on: date
    employment_type: EmploymentType = "Internship"
    work_mode: WorkMode | Literal[""] = ""
    active: bool = True

    @model_validator(mode="after")
    def check_dates(self) -> "JobInput":
        if self.application_deadline < self.application_opens:
            raise ValueError("Tenggat pendaftaran tidak boleh sebelum tanggal dibuka.")
        return self


class AdminJob(JobInput):
    id: str


class JobStatus(BaseModel):
    active: bool


def job_fields(data: JobInput) -> dict:
    fields = data.model_dump()
    # Kolom source_url bertipe teks, bukan objek URL Pydantic.
    fields["source_url"] = str(data.source_url)
    return fields


def find_job(db: Db, job_id: str) -> CuratedJob:
    job = db.get(CuratedJob, job_id)
    if job is None:
        raise HTTPException(404, "Lowongan tidak ditemukan.")
    return job


@router.get("", response_model=list[AdminJob])
def list_all_jobs(_: CurrentAdmin, db: Db) -> list[CuratedJob]:
    # Admin melihat semua lowongan, termasuk yang sudah lewat tenggat dan yang nonaktif.
    query = select(CuratedJob).order_by(CuratedJob.application_deadline.desc(), CuratedJob.id)
    return list(db.scalars(query))


@router.post("", response_model=AdminJob, status_code=201)
def create_job(data: JobInput, admin: CurrentAdmin, db: Db) -> CuratedJob:
    job = CuratedJob(id=f"admin-{uuid4().hex[:12]}", **job_fields(data))
    db.add(job)
    record(db, admin, "job.create", "job", job.id, {"title": job.title, "active": job.active})
    db.commit()
    return job


@router.put("/{job_id}", response_model=AdminJob)
def update_job(job_id: str, data: JobInput, admin: CurrentAdmin, db: Db) -> CuratedJob:
    job = find_job(db, job_id)
    # Log hanya mencatat kolom yang benar-benar berubah, berikut nilai lama dan barunya.
    changes = {}
    for name, value in job_fields(data).items():
        old = getattr(job, name)
        if old != value:
            changes[name] = {"from": jsonable(old), "to": jsonable(value)}
            setattr(job, name, value)
    if changes:
        record(db, admin, "job.update", "job", job.id, {"title": job.title, "changes": changes})
        db.commit()
    return job


@router.patch("/{job_id}/status", response_model=AdminJob)
def set_job_status(job_id: str, data: JobStatus, admin: CurrentAdmin, db: Db) -> CuratedJob:
    job = find_job(db, job_id)
    if job.active != data.active:
        job.active = data.active
        action = "job.activate" if data.active else "job.deactivate"
        record(db, admin, action, "job", job.id, {"title": job.title})
        db.commit()
    return job
