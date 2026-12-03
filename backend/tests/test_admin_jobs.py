from datetime import date

import pytest
from fastapi.testclient import TestClient

from app.admin_cli import main as admin_cli
from tests.conftest import register

NEW_JOB = {
    "title": "Data analyst intern",
    "organization": "PT Contoh Data",
    "unit": "Tim Analitik",
    "location": "Yogyakarta",
    "description": "Membantu analisis data penjualan.",
    "skill_tags": ["SQL", " Python "],
    "skill_basis": "curator",
    "application_opens": "2026-12-01",
    "application_deadline": "2026-12-31",
    "source_url": "https://contoh.id/lowongan/1",
    "verified_on": "2026-12-03",
}


@pytest.fixture
def admin(client: TestClient) -> dict[str, str]:
    headers = register(client, "admin@ugm.ac.id")
    assert admin_cli(["set-role", "Admin@UGM.ac.id", "admin"]) == 0
    return headers


@pytest.fixture
def today(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr("app.api.jobs.jakarta_today", lambda: date(2026, 12, 3))


def test_me_reports_role(client: TestClient, admin: dict[str, str]):
    user = register(client)
    assert client.get("/api/auth/me", headers=admin).json()["role"] == "admin"
    assert client.get("/api/auth/me", headers=user).json()["role"] == "user"


def test_admin_cli_rejects_unknown_account(capsys: pytest.CaptureFixture[str]):
    assert admin_cli(["set-role", "belum@ugm.ac.id", "admin"]) == 1
    assert "tidak ditemukan" in capsys.readouterr().err


def test_admin_cli_rejects_unknown_role(client: TestClient):
    register(client, "admin@ugm.ac.id")
    with pytest.raises(SystemExit):
        admin_cli(["set-role", "admin@ugm.ac.id", "raja"])


@pytest.mark.parametrize(
    ("method", "path", "body"),
    [
        ("get", "/api/admin/jobs", None),
        ("post", "/api/admin/jobs", NEW_JOB),
        ("put", "/api/admin/jobs/kemenpar-01", NEW_JOB),
        ("patch", "/api/admin/jobs/kemenpar-01/status", {"active": False}),
    ],
)
def test_admin_routes_require_admin(client: TestClient, method: str, path: str, body):
    kwargs = {"json": body} if body is not None else {}
    assert getattr(client, method)(path, **kwargs).status_code == 401
    user = register(client)
    assert getattr(client, method)(path, headers=user, **kwargs).status_code == 403


def test_admin_lists_every_job_including_archived(client: TestClient, admin: dict[str, str]):
    response = client.get("/api/admin/jobs", headers=admin)
    assert response.status_code == 200
    jobs = response.json()
    assert len(jobs) == 50
    assert all(job["active"] is True for job in jobs)


def test_admin_creates_job_visible_in_public_catalog(
    client: TestClient, admin: dict[str, str], today: None
):
    response = client.post("/api/admin/jobs", json=NEW_JOB, headers=admin)
    assert response.status_code == 201, response.text
    job = response.json()
    assert job["id"].startswith("admin-")
    assert job["skill_tags"] == ["SQL", "Python"]
    assert job["active"] is True

    public = {item["id"]: item for item in client.get("/api/jobs").json()}
    assert public[job["id"]]["title"] == "Data analyst intern"


def test_admin_updates_job(client: TestClient, admin: dict[str, str]):
    job = client.post("/api/admin/jobs", json=NEW_JOB, headers=admin).json()
    changed = {**NEW_JOB, "title": "Business intelligence intern", "skill_tags": ["Power BI"]}
    response = client.put(f"/api/admin/jobs/{job['id']}", json=changed, headers=admin)
    assert response.status_code == 200
    assert response.json()["title"] == "Business intelligence intern"
    assert response.json()["skill_tags"] == ["Power BI"]

    listed = {item["id"]: item for item in client.get("/api/admin/jobs", headers=admin).json()}
    assert listed[job["id"]]["title"] == "Business intelligence intern"


def test_deactivated_job_disappears_from_public_catalog(
    client: TestClient, admin: dict[str, str], today: None
):
    job = client.post("/api/admin/jobs", json=NEW_JOB, headers=admin).json()
    off = client.patch(f"/api/admin/jobs/{job['id']}/status", json={"active": False}, headers=admin)
    assert off.status_code == 200 and off.json()["active"] is False

    for params in ({}, {"include_archived": "true"}):
        ids = {item["id"] for item in client.get("/api/jobs", params=params).json()}
        assert job["id"] not in ids
    admin_ids = {item["id"] for item in client.get("/api/admin/jobs", headers=admin).json()}
    assert job["id"] in admin_ids

    client.patch(f"/api/admin/jobs/{job['id']}/status", json={"active": True}, headers=admin)
    assert job["id"] in {item["id"] for item in client.get("/api/jobs").json()}


@pytest.mark.parametrize(
    "change",
    [
        {"title": ""},
        {"skill_tags": []},
        {"skill_tags": ["  "]},
        {"skill_basis": "tebakan"},
        {"source_url": "bukan-url"},
        {"application_deadline": "2026-11-30"},
    ],
)
def test_admin_job_input_is_validated(client: TestClient, admin: dict[str, str], change: dict):
    response = client.post("/api/admin/jobs", json={**NEW_JOB, **change}, headers=admin)
    assert response.status_code == 422


def test_unknown_job_returns_404(client: TestClient, admin: dict[str, str]):
    assert client.put("/api/admin/jobs/tidak-ada", json=NEW_JOB, headers=admin).status_code == 404
    status = client.patch("/api/admin/jobs/tidak-ada/status", json={"active": False}, headers=admin)
    assert status.status_code == 404


def test_revoked_admin_loses_access(client: TestClient, admin: dict[str, str]):
    assert admin_cli(["set-role", "admin@ugm.ac.id", "user"]) == 0
    assert client.get("/api/admin/jobs", headers=admin).status_code == 403
