import pytest
from fastapi.testclient import TestClient
from sqlalchemy import text

from app.api import auth
from app.core.config import get_settings
from app.db import get_engine
from tests.conftest import register
from tests.test_google_auth import google_key, id_token


@pytest.fixture
def google_keys(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(auth, "google_signing_key", lambda token: google_key.public_key())


def me(client: TestClient, token: str) -> dict:
    response = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert response.status_code == 200
    return response.json()


def test_register_stores_trimmed_full_name(client: TestClient):
    response = client.post(
        "/api/auth/register",
        json={"email": "budi@ugm.ac.id", "password": "rahasia123", "full_name": "  Budi   S. "},
    )
    assert response.status_code == 201, response.text
    account = me(client, response.json()["access_token"])
    assert account["full_name"] == "Budi S."
    assert account["email_verified"] is False
    assert account["role"] == "user"


def test_register_without_full_name_is_still_accepted(client: TestClient):
    headers = register(client)
    account = client.get("/api/auth/me", headers=headers).json()
    assert account["full_name"] is None


@pytest.mark.parametrize("full_name", ["   ", None])
def test_blank_full_name_is_stored_as_null(client: TestClient, full_name):
    response = client.post(
        "/api/auth/register",
        json={"email": "a@ugm.ac.id", "password": "rahasia123", "full_name": full_name},
    )
    assert me(client, response.json()["access_token"])["full_name"] is None


def test_register_rejects_overlong_full_name(client: TestClient):
    response = client.post(
        "/api/auth/register",
        json={"email": "a@ugm.ac.id", "password": "rahasia123", "full_name": "x" * 121},
    )
    assert response.status_code == 422


def test_google_signup_stores_name_claim(client: TestClient, google_keys):
    response = client.post("/api/auth/google", json={"credential": id_token(name="Sari Dewi")})
    account = me(client, response.json()["access_token"])
    assert account["full_name"] == "Sari Dewi"
    assert account["email_verified"] is True

    # Nama yang sudah ada tidak ditimpa pada login berikutnya.
    again = client.post("/api/auth/google", json={"credential": id_token(name="Nama Lain")})
    assert me(client, again.json()["access_token"])["full_name"] == "Sari Dewi"


def test_google_login_fills_missing_name(client: TestClient, google_keys):
    client.post("/api/auth/google", json={"credential": id_token()})
    with get_engine(get_settings().database_url).begin() as connection:
        connection.execute(text("UPDATE users SET full_name = NULL"))
    response = client.post("/api/auth/google", json={"credential": id_token(name="Sari")})
    assert me(client, response.json()["access_token"])["full_name"] == "Sari"
