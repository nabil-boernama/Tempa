"""Pencatatan audit log untuk aksi admin (FR-9)."""

from datetime import date
from typing import Any

from sqlalchemy.orm import Session

from app.models import AuditLog, User


def jsonable(value: Any) -> Any:
    return value.isoformat() if isinstance(value, date) else value


def record(
    db: Session,
    actor: User | None,
    action: str,
    target_type: str,
    target_id: str,
    details: dict[str, Any] | None = None,
    actor_label: str = "cli",
) -> None:
    """Menambah baris log ke sesi; ikut tersimpan pada commit yang sama dengan perubahannya."""
    db.add(
        AuditLog(
            actor_id=actor.id if actor else None,
            actor_email=actor.email if actor else actor_label,
            action=action,
            target_type=target_type,
            target_id=target_id,
            details={key: jsonable(value) for key, value in (details or {}).items()},
        )
    )
