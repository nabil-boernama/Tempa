"""Kelola role akun dan baca audit log; khusus super admin (FR-9)."""

from datetime import datetime
from typing import Literal
from uuid import UUID

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, EmailStr
from sqlalchemy import func, select

from app.api.auth import CurrentSuperAdmin, Role
from app.audit import record
from app.db import Db
from app.models import AuditLog, User

router = APIRouter(prefix="/admin", tags=["admin"])


class UserRow(BaseModel):
    id: UUID
    email: EmailStr
    role: Role


class RoleChange(BaseModel):
    role: Role


class AuditEntry(BaseModel):
    id: int
    created_at: datetime
    actor_email: str
    action: str
    target_type: str
    target_id: str
    details: dict


class AuditPage(BaseModel):
    items: list[AuditEntry]
    total: int


@router.get("/users", response_model=list[UserRow])
def list_users(
    _: CurrentSuperAdmin,
    db: Db,
    q: str = Query("", max_length=254),
    role: Role | None = None,
) -> list[User]:
    query = select(User).order_by(User.email).limit(200)
    if q.strip():
        query = query.where(User.email.contains(q.strip().lower()))
    if role:
        query = query.where(User.role == role)
    return list(db.scalars(query))


@router.patch("/users/{user_id}/role", response_model=UserRow)
def change_role(user_id: UUID, data: RoleChange, admin: CurrentSuperAdmin, db: Db) -> User:
    # Mencegah super admin terakhir mengunci dirinya sendiri keluar dari panel.
    if user_id == admin.id:
        raise HTTPException(400, "Kamu tidak bisa mengubah role akunmu sendiri.")
    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(404, "Akun tidak ditemukan.")
    if user.role != data.role:
        details = {"email": user.email, "from": user.role, "to": data.role}
        user.role = data.role
        record(db, admin, "user.role_change", "user", str(user.id), details)
        db.commit()
    return user


@router.get("/audit-logs", response_model=AuditPage)
def list_audit_logs(
    _: CurrentSuperAdmin,
    db: Db,
    category: Literal["job", "user"] | None = None,
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
) -> AuditPage:
    query = select(AuditLog)
    if category:
        query = query.where(AuditLog.action.startswith(f"{category}."))
    total = db.scalar(select(func.count()).select_from(query.subquery())) or 0
    rows = db.scalars(query.order_by(AuditLog.id.desc()).limit(limit).offset(offset))
    return AuditPage(
        items=[AuditEntry.model_validate(row, from_attributes=True) for row in rows], total=total
    )
