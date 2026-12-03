from datetime import date, datetime, timedelta, timezone
from typing import Literal
from uuid import UUID

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, HttpUrl
from sqlalchemy import select

from app.api.auth import CurrentAdmin
from app.audit import record
from app.db import Db
from app.models import CuratedJob, JobReport, PersonalJob, User

router = APIRouter(prefix="/jobs", tags=["lowongan"])
admin_router = APIRouter(prefix="/admin", tags=["administrasi katalog"])
jakarta_timezone = timezone(timedelta(hours=7), "WIB")


# Nilai sama dengan preferensi profil (frontend lib/profile.ts); string kosong = belum diketahui.
EmploymentType = Literal["Internship", "Full-time", "Part-time", "Freelance", "Kontrak"]
WorkMode = Literal["Office", "Hybrid", "Remote"]
EMPLOYMENT_TYPES: tuple[str, ...] = EmploymentType.__args__
WORK_MODES: tuple[str, ...] = WorkMode.__args__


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
    employment_type: EmploymentType
    work_mode: WorkMode | Literal[""]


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


@router.get("/{job_id}", response_model=JobListing)
def job_details(job_id: str, db: Db) -> CuratedJob:
    job = db.get(CuratedJob, job_id)
    if job is None or not job.active:
        raise HTTPException(404, "Lowongan tidak ditemukan.")
    return job


class ReportState(BaseModel):
    resolved: bool


class ReportDetails(ReportState):
    job_id: str
    reporter_email: str
    reporter_name: str | None
    catalog_id: str | None
    title: str
    description: str
    source_url: HttpUrl | None
    reason: str
    created_at: datetime


@admin_router.get("/job-reports", response_model=list[ReportDetails])
def list_job_reports(admin: CurrentAdmin, db: Db, resolved: bool = False) -> list[ReportDetails]:
    rows = db.execute(
        select(JobReport, PersonalJob, User)
        .join(PersonalJob, JobReport.job_id == PersonalJob.id)
        .join(User, PersonalJob.user_id == User.id)
        .where(JobReport.resolved == resolved)
        .order_by(JobReport.created_at.desc(), JobReport.job_id)
    )
    return [
        ReportDetails(
            job_id=str(report.job_id),
            reporter_email=reporter.email,
            reporter_name=reporter.full_name,
            catalog_id=job.catalog_id,
            title=job.title,
            description=job.description,
            source_url=job.source_url,
            reason=report.reason,
            resolved=report.resolved,
            created_at=report.created_at,
        )
        for report, job, reporter in rows
    ]


@admin_router.patch("/job-reports/{job_id}", response_model=ReportState)
def set_report_state(job_id: UUID, data: ReportState, admin: CurrentAdmin, db: Db) -> ReportState:
    report = db.get(JobReport, job_id)
    if report is None:
        raise HTTPException(404, "Laporan tidak ditemukan.")
    if report.resolved != data.resolved:
        report.resolved = data.resolved
        action = "job_report.resolve" if data.resolved else "job_report.reopen"
        job = db.get(PersonalJob, report.job_id)
        details = {"title": job.title} if job else {}
        record(db, admin, action, "job_report", str(job_id), details)
        db.commit()
    return data
