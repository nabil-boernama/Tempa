import logging
import secrets
import smtplib
import ssl
import time
from email.message import EmailMessage
from hashlib import sha256
from uuid import UUID

from fastapi import APIRouter, BackgroundTasks, HTTPException, Response
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy import delete, select, update
from sqlalchemy.exc import IntegrityError

from app.api.auth import CurrentUser, password_hash
from app.core.config import get_settings
from app.db import Db
from app.models import AccountAction, User

router = APIRouter(prefix="/auth", tags=["auth"])
logger = logging.getLogger(__name__)
verify_email = "verify_email"
reset_password = "reset_password"


class EmailRequest(BaseModel):
    email: EmailStr


class ActionToken(BaseModel):
    token: str = Field(min_length=32, max_length=128)


class PasswordReset(ActionToken):
    password: str = Field(min_length=8, max_length=128)


def token_digest(token: str) -> str:
    return sha256(token.encode()).hexdigest()


def send_account_email(address: str, purpose: str, token: str) -> None:
    settings = get_settings()
    verify = purpose == verify_email
    route = "verify-email" if verify else "reset-password"
    link = f"{str(settings.account_link_base_url).rstrip('/')}/{route}#token={token}"
    message = EmailMessage()
    message["From"] = settings.smtp_sender
    message["To"] = address
    message["Subject"] = "Verifikasi email Tempa" if verify else "Atur ulang kata sandi Tempa"
    message.set_content(f"Buka tautan berikut untuk melanjutkan:\n{link}\n")
    tls = ssl.create_default_context()
    try:
        if settings.smtp_port == 465:
            connection = smtplib.SMTP_SSL(
                settings.smtp_host, settings.smtp_port, timeout=10, context=tls
            )
        else:
            connection = smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=10)
        with connection as smtp:
            if settings.smtp_port != 465:
                smtp.starttls(context=tls)
            if settings.smtp_username:
                smtp.login(settings.smtp_username, settings.smtp_password.get_secret_value())
            smtp.send_message(message)
    except (OSError, smtplib.SMTPException):
        logger.warning("Pengiriman email akun Tempa gagal (%s).", purpose)


def queue_action(db: Db, tasks: BackgroundTasks, email: str, purpose: str) -> Response:
    settings = get_settings()
    if not (settings.smtp_host and settings.smtp_sender):
        raise HTTPException(503, "Pengiriman email belum dikonfigurasi.")
    user = db.scalar(select(User).where(User.email == email).with_for_update())
    if (
        user is None
        or user.password_hash is None
        or (purpose == verify_email and user.email_verified)
    ):
        return Response(status_code=202)
    now = int(time.time())
    action = db.get(AccountAction, (user.id, purpose))
    if action is not None and now - action.issued_at < 60:
        return Response(status_code=202)
    if action is None:
        action = AccountAction(user_id=user.id, purpose=purpose)
        db.add(action)
    token = secrets.token_urlsafe(32)
    action.token_hash = token_digest(token)
    action.issued_at = now
    action.expires_at = now + (86400 if purpose == verify_email else 1800)
    action.token_version = user.token_version
    try:
        db.commit()
    except IntegrityError:
        # A concurrent issuance for the same account already queued an email.
        db.rollback()
    else:
        tasks.add_task(send_account_email, email, purpose, token)
    return Response(status_code=202)


def consume_action(db: Db, token: str, purpose: str) -> tuple[UUID, int]:
    condition = (
        AccountAction.token_hash == token_digest(token),
        AccountAction.purpose == purpose,
        AccountAction.expires_at > int(time.time()),
    )
    user_id = db.scalar(select(AccountAction.user_id).where(*condition))
    if user_id is None:
        raise HTTPException(400, "Tautan tidak valid atau sudah kedaluwarsa.")
    # Lock in the same order as issuance to serialize expiry and token replacement.
    db.scalar(select(User.id).where(User.id == user_id).with_for_update())
    action = db.execute(
        delete(AccountAction)
        .where(*condition, AccountAction.expires_at > int(time.time()))
        .returning(AccountAction.user_id, AccountAction.token_version)
    ).one_or_none()
    if action is None:
        raise HTTPException(400, "Tautan tidak valid atau sudah kedaluwarsa.")
    return action.user_id, action.token_version


@router.post("/email-verification/request", status_code=202)
def request_verification(db: Db, user: CurrentUser, tasks: BackgroundTasks) -> Response:
    return queue_action(db, tasks, user.email, verify_email)


@router.post("/email-verification/confirm", status_code=204)
def confirm_verification(data: ActionToken, db: Db) -> Response:
    user_id, _ = consume_action(db, data.token, verify_email)
    db.execute(update(User).where(User.id == user_id).values(email_verified=True))
    db.commit()
    return Response(status_code=204)


@router.post("/password-reset/request", status_code=202)
def request_password_reset(data: EmailRequest, db: Db, tasks: BackgroundTasks) -> Response:
    return queue_action(db, tasks, data.email.lower(), reset_password)


@router.post("/password-reset/confirm", status_code=204)
def confirm_password_reset(data: PasswordReset, db: Db) -> Response:
    user_id, version = consume_action(db, data.token, reset_password)
    changed = db.execute(
        update(User)
        .where(User.id == user_id, User.token_version == version, User.password_hash.is_not(None))
        .values(
            password_hash=password_hash.hash(data.password), token_version=User.token_version + 1
        )
        .returning(User.id)
    ).scalar_one_or_none()
    if changed is None:
        raise HTTPException(400, "Tautan tidak valid atau sudah kedaluwarsa.")
    db.commit()
    return Response(status_code=204)
