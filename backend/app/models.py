from datetime import date, datetime
from typing import Any
from uuid import UUID, uuid4

from sqlalchemy import (
    JSON,
    DateTime,
    ForeignKey,
    LargeBinary,
    String,
    Text,
    UniqueConstraint,
    Uuid,
    func,
    true,
)
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


class Base(DeclarativeBase):
    pass


class User(Base):
    __tablename__ = "users"

    id: Mapped[UUID] = mapped_column(Uuid, primary_key=True, default=uuid4)
    email: Mapped[str] = mapped_column(String(254), unique=True)
    # Kosong untuk akun yang hanya login lewat Google.
    password_hash: Mapped[str | None] = mapped_column(String(255))
    google_sub: Mapped[str | None] = mapped_column(String(255), unique=True)
    # "user", "admin" (kurasi lowongan, FR-9), atau "super_admin" (juga kelola role
    # dan baca audit log). Super admin pertama ditetapkan lewat `python -m app.admin_cli`.
    role: Mapped[str] = mapped_column(String(16), default="user", server_default="user")
    email_verified: Mapped[bool] = mapped_column(default=False)
    token_version: Mapped[int] = mapped_column(default=0)
    # Nama lengkap dari form daftar atau klaim `name` Google; kosong untuk akun lama.
    full_name: Mapped[str | None] = mapped_column(String(120))


class Profile(Base):
    __tablename__ = "profiles"

    user_id: Mapped[UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), primary_key=True
    )
    name: Mapped[str] = mapped_column(String(120))
    campus: Mapped[str] = mapped_column(String(180))
    major: Mapped[str] = mapped_column(String(180))
    semester: Mapped[int]
    # Ditampilkan sebagai "Posisi Pekerjaan yang Diinginkan" di Figma.
    career_interest: Mapped[str] = mapped_column(String(300))
    six_month_goal: Mapped[str] = mapped_column(String(1000))
    phone: Mapped[str] = mapped_column(String(30), default="", server_default="")
    birth_date: Mapped[date | None] = mapped_column(nullable=True)
    location: Mapped[str] = mapped_column(String(120), default="", server_default="")
    job_type: Mapped[str] = mapped_column(String(40), default="", server_default="")
    industry: Mapped[str] = mapped_column(String(120), default="", server_default="")
    preferred_location: Mapped[str] = mapped_column(String(120), default="", server_default="")
    work_modes: Mapped[list[str]] = mapped_column(JSON, default=list, server_default="[]")


class CV(Base):
    __tablename__ = "cvs"

    id: Mapped[UUID] = mapped_column(Uuid, primary_key=True, default=uuid4)
    user_id: Mapped[UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    filename: Mapped[str] = mapped_column(String(255))
    # CV baru disimpan di Azure Blob (blob_name); kolom pdf hanya untuk CV lama sebelum #16.
    pdf: Mapped[bytes | None] = mapped_column(LargeBinary, deferred=True)
    blob_name: Mapped[str | None] = mapped_column(String(300))
    extracted: Mapped[dict] = mapped_column(JSON)
    confirmed: Mapped[bool] = mapped_column(default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class CuratedJob(Base):
    __tablename__ = "curated_jobs"

    id: Mapped[str] = mapped_column(String(40), primary_key=True)
    title: Mapped[str] = mapped_column(String(200))
    organization: Mapped[str] = mapped_column(String(180))
    unit: Mapped[str] = mapped_column(String(240))
    location: Mapped[str] = mapped_column(String(120))
    description: Mapped[str] = mapped_column(Text)
    skill_tags: Mapped[list[str]] = mapped_column(JSON)
    skill_basis: Mapped[str] = mapped_column(String(16))
    application_opens: Mapped[date]
    application_deadline: Mapped[date]
    source_url: Mapped[str] = mapped_column(Text)
    verified_on: Mapped[date]
    # Nilai sama dengan preferensi profil: Internship/Full-time/Part-time/Freelance/Kontrak.
    employment_type: Mapped[str] = mapped_column(
        String(20), default="Internship", server_default="Internship"
    )
    # Office/Hybrid/Remote, atau kosong bila belum diketahui.
    work_mode: Mapped[str] = mapped_column(String(10), default="", server_default="")
    # Lowongan nonaktif disembunyikan dari katalog publik tanpa dihapus.
    active: Mapped[bool] = mapped_column(default=True, server_default=true())


class AuditLog(Base):
    """Jejak setiap perubahan dari panel admin dan CLI admin; tidak pernah diubah."""

    __tablename__ = "audit_logs"

    id: Mapped[int] = mapped_column(primary_key=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    # Kosong untuk perubahan dari CLI, atau bila akun pelakunya sudah dihapus.
    actor_id: Mapped[UUID | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"))
    # Salinan email pelaku saat itu, supaya log tetap terbaca bila akunnya berubah.
    actor_email: Mapped[str] = mapped_column(String(254))
    action: Mapped[str] = mapped_column(String(40), index=True)
    target_type: Mapped[str] = mapped_column(String(20))
    target_id: Mapped[str] = mapped_column(String(64))
    details: Mapped[dict] = mapped_column(JSON)


class PersonalJob(Base):
    __tablename__ = "personal_jobs"
    __table_args__ = (UniqueConstraint("user_id", "catalog_id", name="uq_personal_jobs_catalog"),)

    id: Mapped[UUID] = mapped_column(Uuid, primary_key=True, default=uuid4)
    user_id: Mapped[UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    catalog_id: Mapped[str | None] = mapped_column(
        ForeignKey("curated_jobs.id", ondelete="SET NULL")
    )
    title: Mapped[str] = mapped_column(String(200))
    organization: Mapped[str] = mapped_column(String(180))
    location: Mapped[str] = mapped_column(String(120))
    description: Mapped[str] = mapped_column(Text)
    required_skills: Mapped[list[str]] = mapped_column(JSON)
    source_url: Mapped[str | None] = mapped_column(Text)
    employment_type: Mapped[str] = mapped_column(String(20), default="", server_default="")
    work_mode: Mapped[str] = mapped_column(String(10), default="", server_default="")
    status: Mapped[str] = mapped_column(String(16))
    # Hasil matching terakhir (MatchResult + cv_id + analyzed_at); dikosongkan bila lowongan diubah.
    last_match: Mapped[dict[str, Any] | None] = mapped_column(JSON, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class JobReport(Base):
    __tablename__ = "job_reports"

    job_id: Mapped[UUID] = mapped_column(
        ForeignKey("personal_jobs.id", ondelete="CASCADE"), primary_key=True
    )
    reason: Mapped[str] = mapped_column(String(1000))
    resolved: Mapped[bool] = mapped_column(default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class InterviewSession(Base):
    __tablename__ = "interview_sessions"

    id: Mapped[UUID] = mapped_column(Uuid, primary_key=True, default=uuid4)
    user_id: Mapped[UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    job_title: Mapped[str] = mapped_column(String(200))
    job_key: Mapped[str] = mapped_column(String(600))
    questions: Mapped[list[str]] = mapped_column(JSON)
    # Lowongan asal sesi (katalog atau My Jobs) dan salinan datanya saat sesi dibuat, supaya
    # riwayat tetap lengkap walau lowongan kemudian dihapus.
    catalog_id: Mapped[str | None] = mapped_column(
        ForeignKey("curated_jobs.id", ondelete="SET NULL", name="fk_interview_sessions_catalog")
    )
    personal_job_id: Mapped[UUID | None] = mapped_column(
        ForeignKey(
            "personal_jobs.id", ondelete="SET NULL", name="fk_interview_sessions_personal_job"
        )
    )
    organization: Mapped[str] = mapped_column(String(180), default="", server_default="")
    location: Mapped[str] = mapped_column(String(120), default="", server_default="")
    employment_type: Mapped[str] = mapped_column(String(20), default="", server_default="")
    work_mode: Mapped[str] = mapped_column(String(10), default="", server_default="")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class InterviewAnswer(Base):
    __tablename__ = "interview_answers"

    session_id: Mapped[UUID] = mapped_column(
        ForeignKey("interview_sessions.id", ondelete="CASCADE"), primary_key=True
    )
    question_number: Mapped[int] = mapped_column(primary_key=True)
    transcript: Mapped[str] = mapped_column(Text)
    speech_observations: Mapped[str | None] = mapped_column(Text)
    evaluation: Mapped[dict] = mapped_column(JSON)


class AccountAction(Base):
    __tablename__ = "account_actions"

    user_id: Mapped[UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), primary_key=True
    )
    purpose: Mapped[str] = mapped_column(String(16), primary_key=True)
    token_hash: Mapped[str] = mapped_column(String(64), unique=True)
    issued_at: Mapped[int]
    expires_at: Mapped[int]
    token_version: Mapped[int]
