from datetime import UTC, datetime, timedelta

import jwt
import pytest
from fastapi.testclient import TestClient

from tests.conftest import JWT_SECRET, register


def test_register_login_and_me(client: TestClient):
    headers = register(client, "Mahasiswa@UGM.ac.id")

    me = client.get("/api/auth/me", headers=headers)
    assert me.status_code == 200
    assert me.json()["email"] == "mahasiswa@ugm.ac.id"

    login = client.post(
        "/api/auth/login", json={"email": "MAHASISWA@ugm.ac.id", "password": "rahasia123"}
    )
    assert login.status_code == 200
    assert login.json()["token_type"] == "bearer"


def test_password_is_hashed(client: TestClient):
    from sqlalchemy import select

    from app.core.config import get_settings
    from app.db import get_engine
    from app.models import User

    register(client)
    with get_engine(get_settings().database_url).connect() as connection:
        stored = connection.scalar(select(User.password_hash))
    assert stored and "rahasia123" not in stored
    assert stored.startswith("$argon2")


def test_register_rejects_duplicate_email(client: TestClient):
    register(client)
    response = client.post(
        "/api/auth/register", json={"email": "MAHASISWA@ugm.ac.id", "password": "lainlagi123"}
    )
    assert response.status_code == 409


@pytest.mark.parametrize(
    "payload",
    [
        {"email": "bukan-email", "password": "rahasia123"},
        {"email": "a@ugm.ac.id", "password": "pendek"},
        {"email": "a@ugm.ac.id", "password": "x" * 129},
    ],
)
def test_register_validates_input(client: TestClient, payload: dict):
    assert client.post("/api/auth/register", json=payload).status_code == 422


def test_login_rejects_wrong_password_and_unknown_email(client: TestClient):
    register(client)
    wrong = client.post(
        "/api/auth/login", json={"email": "mahasiswa@ugm.ac.id", "password": "salah12345"}
    )
    unknown = client.post(
        "/api/auth/login", json={"email": "tidakada@ugm.ac.id", "password": "rahasia123"}
    )
    assert wrong.status_code == unknown.status_code == 401
    assert wrong.json() == unknown.json()


def token(**overrides) -> str:
    now = datetime.now(UTC)
    claims = {
        "sub": "00000000-0000-0000-0000-000000000000",
        "iss": "tempa-api",
        "iat": now,
        "exp": now + timedelta(hours=1),
    }
    claims.update(overrides)
    return jwt.encode({k: v for k, v in claims.items() if v is not None}, JWT_SECRET, "HS256")


@pytest.mark.parametrize(
    "authorization",
    [
        None,
        "Bearer bukan.token.jwt",
        f"Bearer {token(exp=datetime.now(UTC) - timedelta(seconds=1))}",
        f"Bearer {token(iss='penerbit-lain')}",
        f"Bearer {token(iat=None)}",
        f"Bearer {token()}",  # tanda tangan valid tetapi pengguna tidak ada
        "Bearer " + jwt.encode({"sub": "x", "iss": "tempa-api"}, "kunci-lain" * 4, "HS256"),
    ],
)
def test_me_rejects_invalid_tokens(client: TestClient, authorization: str | None):
    headers = {"Authorization": authorization} if authorization else {}
    response = client.get("/api/auth/me", headers=headers)
    assert response.status_code == 401
    assert response.headers["www-authenticate"] == "Bearer"


def test_token_for_other_user_is_scoped(client: TestClient):
    first = register(client, "a@ugm.ac.id")
    second = register(client, "b@ugm.ac.id")
    assert client.get("/api/auth/me", headers=first).json()["email"] == "a@ugm.ac.id"
    assert client.get("/api/auth/me", headers=second).json()["email"] == "b@ugm.ac.id"


def test_auth_unavailable_without_strong_secret(client: TestClient, monkeypatch):
    from app.core.config import get_settings

    monkeypatch.setenv("JWT_SECRET", "terlalu-pendek")
    get_settings.cache_clear()
    response = client.post(
        "/api/auth/register", json={"email": "a@ugm.ac.id", "password": "rahasia123"}
    )
    assert response.status_code == 503
