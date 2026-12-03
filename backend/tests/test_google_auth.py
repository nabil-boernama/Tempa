import time

import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric import rsa
from fastapi.testclient import TestClient

from app.api import auth
from tests.conftest import GOOGLE_CLIENT_ID, register

google_key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
other_key = rsa.generate_private_key(public_exponent=65537, key_size=2048)


@pytest.fixture(autouse=True)
def google_keys(monkeypatch: pytest.MonkeyPatch) -> None:
    # Ganti pengambilan JWKS Google dengan kunci publik uji.
    monkeypatch.setattr(auth, "google_signing_key", lambda token: google_key.public_key())


def id_token(key=google_key, **overrides) -> str:
    now = int(time.time())
    claims = {
        "iss": "https://accounts.google.com",
        "aud": GOOGLE_CLIENT_ID,
        "sub": "1234567890",
        "email": "Mahasiswa@gmail.com",
        "email_verified": True,
        "iat": now,
        "exp": now + 3600,
    }
    claims.update(overrides)
    return jwt.encode({k: v for k, v in claims.items() if v is not None}, key, "RS256")


def google_login(client: TestClient, credential: str):
    return client.post("/api/auth/google", json={"credential": credential})


def test_google_login_creates_account_then_reuses_it(client: TestClient):
    first = google_login(client, id_token())
    assert first.status_code == 200, first.text
    headers = {"Authorization": f"Bearer {first.json()['access_token']}"}
    me = client.get("/api/auth/me", headers=headers).json()
    assert me["email"] == "mahasiswa@gmail.com"

    # Login berikutnya dicocokkan lewat sub, walau email di Google berubah.
    again = google_login(client, id_token(email="baru@gmail.com"))
    headers = {"Authorization": f"Bearer {again.json()['access_token']}"}
    assert client.get("/api/auth/me", headers=headers).json()["id"] == me["id"]


def test_google_only_account_cannot_password_login(client: TestClient):
    google_login(client, id_token())
    response = client.post(
        "/api/auth/login", json={"email": "mahasiswa@gmail.com", "password": "apa-saja-123"}
    )
    assert response.status_code == 401


def test_google_does_not_take_over_password_account(client: TestClient):
    register(client, "mahasiswa@gmail.com")
    response = google_login(client, id_token())
    assert response.status_code == 409


@pytest.mark.parametrize(
    "credential",
    [
        "bukan-jwt",
        id_token(key=other_key),
        id_token(aud="klien-lain.apps.googleusercontent.com"),
        id_token(iss="https://penipu.example"),
        id_token(exp=int(time.time()) - 60),
        id_token(email=None),
    ],
)
def test_google_rejects_invalid_tokens(client: TestClient, credential: str):
    assert google_login(client, credential).status_code == 401


def test_google_rejects_unverified_email(client: TestClient):
    assert google_login(client, id_token(email_verified=False)).status_code == 403


def test_google_unavailable_without_client_id(client: TestClient, monkeypatch):
    from app.core.config import get_settings

    monkeypatch.delenv("GOOGLE_CLIENT_ID")
    get_settings.cache_clear()
    assert google_login(client, id_token()).status_code == 503


def test_google_jwks_outage_returns_503(client: TestClient, monkeypatch):
    def unreachable(token: str):
        raise jwt.PyJWKClientConnectionError("down")

    monkeypatch.setattr(auth, "google_signing_key", unreachable)
    assert google_login(client, id_token()).status_code == 503
