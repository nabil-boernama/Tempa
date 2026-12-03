from datetime import UTC, datetime, timedelta
from typing import Annotated, Any, Literal
from uuid import UUID

import jwt
from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pwdlib import PasswordHash
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from app.core.config import get_settings
from app.db import Db
from app.models import User

router = APIRouter(prefix="/auth", tags=["auth"])
bearer = HTTPBearer(auto_error=False)
password_hash = PasswordHash.recommended()
dummy_hash = password_hash.hash("tempa-unknown-account")
issuer = "tempa-api"
google_issuers = ("accounts.google.com", "https://accounts.google.com")
google_jwks = jwt.PyJWKClient("https://www.googleapis.com/oauth2/v3/certs", timeout=10)


class Credentials(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class Registration(Credentials):
    # Opsional supaya klien lama yang hanya mengirim email + kata sandi tetap berfungsi.
    full_name: str | None = Field(default=None, max_length=120)


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class GoogleCredential(BaseModel):
    # ID token (JWT) dari Google Identity Services di frontend.
    credential: str = Field(min_length=1, max_length=4096)


Role = Literal["user", "admin", "super_admin"]
ROLE_RANK: dict[str, int] = {"user": 0, "admin": 1, "super_admin": 2}


class Account(BaseModel):
    id: UUID
    email: EmailStr
    role: Role
    email_verified: bool
    full_name: str | None


def signing_key() -> str:
    key = get_settings().jwt_secret.get_secret_value()
    if len(key.encode()) < 32:
        raise HTTPException(503, "Autentikasi belum dikonfigurasi.")
    return key


def invalid_credentials() -> HTTPException:
    return HTTPException(401, "Kredensial tidak valid.", headers={"WWW-Authenticate": "Bearer"})


def issue_token(user: User, key: str) -> Token:
    now = datetime.now(UTC)
    token = jwt.encode(
        {
            "sub": str(user.id),
            "iss": issuer,
            "iat": now,
            "exp": now + timedelta(hours=1),
            "ver": user.token_version,
        },
        key,
        algorithm="HS256",
    )
    return Token(access_token=token)


def get_current_user(
    db: Db, credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)]
) -> User:
    if credentials is None:
        raise invalid_credentials()
    try:
        claims = jwt.decode(
            credentials.credentials,
            signing_key(),
            algorithms=["HS256"],
            issuer=issuer,
            options={"require": ["sub", "iss", "iat", "exp"]},
        )
        user_id = UUID(claims["sub"])
    except (jwt.InvalidTokenError, ValueError) as exc:
        raise invalid_credentials() from exc
    user = db.get(User, user_id)
    if user is None or claims.get("ver", 0) != user.token_version:
        raise invalid_credentials()
    return user


CurrentUser = Annotated[User, Depends(get_current_user)]


def get_current_admin(user: CurrentUser) -> User:
    if ROLE_RANK.get(user.role, 0) < ROLE_RANK["admin"]:
        raise HTTPException(403, "Hanya admin yang dapat mengakses fitur ini.")
    return user


def get_current_super_admin(user: CurrentUser) -> User:
    if user.role != "super_admin":
        raise HTTPException(403, "Hanya super admin yang dapat mengakses fitur ini.")
    return user


CurrentAdmin = Annotated[User, Depends(get_current_admin)]
CurrentSuperAdmin = Annotated[User, Depends(get_current_super_admin)]


def clean_name(value: object) -> str | None:
    # Rapikan spasi; nama kosong disimpan sebagai NULL.
    name = " ".join(str(value or "").split())[:120]
    return name or None


@router.post("/register", response_model=Token, status_code=201)
def register(credentials: Registration, db: Db) -> Token:
    key = signing_key()
    if len(credentials.password) < 8:
        raise HTTPException(422, "Kata sandi harus terdiri dari minimal 8 karakter.")
    user = User(
        email=credentials.email.lower(),
        password_hash=password_hash.hash(credentials.password),
        full_name=clean_name(credentials.full_name),
    )
    db.add(user)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(409, "Alamat email sudah terdaftar.") from exc
    return issue_token(user, key)


@router.post("/login", response_model=Token)
def login(credentials: Credentials, db: Db) -> Token:
    key = signing_key()
    user = db.scalar(select(User).where(User.email == credentials.email.lower()))
    stored_hash = user.password_hash if user and user.password_hash else None
    valid = password_hash.verify(credentials.password, stored_hash or dummy_hash)
    if user is None or stored_hash is None or not valid:
        raise invalid_credentials()
    return issue_token(user, key)


def google_signing_key(token: str) -> Any:
    return google_jwks.get_signing_key_from_jwt(token).key


def verify_google_token(token: str, client_id: str) -> dict[str, Any]:
    try:
        claims = jwt.decode(
            token,
            google_signing_key(token),
            algorithms=["RS256"],
            audience=client_id,
            options={"require": ["sub", "iss", "aud", "exp", "iat", "email"]},
        )
    except jwt.PyJWKClientConnectionError as exc:
        raise HTTPException(503, "Layanan Google tidak dapat dihubungi.") from exc
    except jwt.PyJWTError as exc:
        raise invalid_credentials() from exc
    if claims["iss"] not in google_issuers:
        raise invalid_credentials()
    if claims.get("email_verified") is not True:
        raise HTTPException(403, "Email akun Google belum terverifikasi.")
    return claims


@router.post("/google", response_model=Token)
def google_login(data: GoogleCredential, db: Db) -> Token:
    key = signing_key()
    client_id = get_settings().google_client_id
    if not client_id:
        raise HTTPException(503, "Login Google belum dikonfigurasi.")
    claims = verify_google_token(data.credential, client_id)
    google_sub, email = str(claims["sub"]), str(claims["email"]).lower()
    name = clean_name(claims.get("name"))
    user = db.scalar(select(User).where(User.google_sub == google_sub))
    if user is not None:
        if user.full_name is None and name:
            user.full_name = name
            db.commit()
        return issue_token(user, key)
    if db.scalar(select(User.id).where(User.email == email)) is not None:
        # Tidak digabung otomatis: akun email-password belum memverifikasi kepemilikan email,
        # jadi penggabungan otomatis membuka celah pengambilalihan akun.
        raise HTTPException(409, "Email sudah terdaftar. Masuk dengan email dan kata sandi.")
    user = User(
        email=email,
        password_hash=None,
        google_sub=google_sub,
        email_verified=True,
        full_name=name,
    )
    db.add(user)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(409, "Akun Google ini sedang didaftarkan. Coba lagi.") from exc
    return issue_token(user, key)


@router.get("/me", response_model=Account)
def me(user: CurrentUser) -> User:
    return user
