from datetime import date, datetime
from uuid import UUID, uuid4

from sqlalchemy import JSON, DateTime, ForeignKey, LargeBinary, String, Text, Uuid, func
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


class Profile(Base):
    __tablename__ = "profiles"

    user_id: Mapped[UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), primary_key=True
    )
    name: Mapped[str] = mapped_column(String(120))
    campus: Mapped[str] = mapped_column(String(180))
    major: Mapped[str] = mapped_column(String(180))
    semester: Mapped[int]
    career_interest: Mapped[str] = mapped_column(String(300))
    six_month_goal: Mapped[str] = mapped_column(String(1000))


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
