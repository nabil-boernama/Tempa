import pytest
from fastapi.testclient import TestClient

from app.admin_cli import main as admin_cli
from tests.conftest import register
from tests.test_admin_jobs import NEW_JOB


@pytest.fixture
def super_admin(client: TestClient) -> dict[str, str]:
    headers = register(client, "super@ugm.ac.id")
    assert admin_cli(["set-role", "super@ugm.ac.id", "super_admin"]) == 0
    return headers


def user_id(client: TestClient, headers: dict[str, str]) -> str:
    return client.get("/api/auth/me", headers=headers).json()["id"]


def audit(client: TestClient, headers: dict[str, str], **params) -> dict:
    response = client.get("/api/admin/audit-logs", params=params, headers=headers)
    assert response.status_code == 200
    return response.json()


@pytest.mark.parametrize(
    ("method", "path"),
    [
        ("get", "/api/admin/users"),
        ("patch", "/api/admin/users/00000000-0000-0000-0000-000000000000/role"),
        ("get", "/api/admin/audit-logs"),
    ],
)
def test_super_admin_routes_reject_admin_and_user(client: TestClient, method: str, path: str):
    kwargs = {"json": {"role": "admin"}} if method == "patch" else {}
    assert getattr(client, method)(path, **kwargs).status_code == 401
    user = register(client, "biasa@ugm.ac.id")
    assert getattr(client, method)(path, headers=user, **kwargs).status_code == 403
    admin_cli(["set-role", "biasa@ugm.ac.id", "admin"])
    assert getattr(client, method)(path, headers=user, **kwargs).status_code == 403


def test_super_admin_can_curate_jobs(client: TestClient, super_admin: dict[str, str]):
    assert client.get("/api/admin/jobs", headers=super_admin).status_code == 200


def test_super_admin_lists_and_filters_users(client: TestClient, super_admin: dict[str, str]):
    register(client, "mhs.satu@ugm.ac.id")
    register(client, "mhs.dua@ugm.ac.id")
    users = client.get("/api/admin/users", headers=super_admin).json()
    assert [u["email"] for u in users] == [
        "mhs.dua@ugm.ac.id",
        "mhs.satu@ugm.ac.id",
        "super@ugm.ac.id",
    ]
    found = client.get("/api/admin/users", params={"q": "SATU"}, headers=super_admin).json()
    assert [u["email"] for u in found] == ["mhs.satu@ugm.ac.id"]
    supers = client.get(
        "/api/admin/users", params={"role": "super_admin"}, headers=super_admin
    ).json()
    assert [u["email"] for u in supers] == ["super@ugm.ac.id"]


def test_super_admin_promotes_user_and_change_is_logged(
    client: TestClient, super_admin: dict[str, str]
):
    target = register(client, "calon.admin@ugm.ac.id")
    target_id = user_id(client, target)
    assert client.get("/api/admin/jobs", headers=target).status_code == 403

    response = client.patch(
        f"/api/admin/users/{target_id}/role", json={"role": "admin"}, headers=super_admin
    )
    assert response.status_code == 200 and response.json()["role"] == "admin"
    assert client.get("/api/admin/jobs", headers=target).status_code == 200

    entry = audit(client, super_admin, category="user")["items"][0]
    assert entry["actor_email"] == "super@ugm.ac.id"
    assert entry["action"] == "user.role_change"
    assert entry["target_id"] == target_id
    assert entry["details"] == {"email": "calon.admin@ugm.ac.id", "from": "user", "to": "admin"}

    # Role yang sama tidak menambah baris log.
    before = audit(client, super_admin)["total"]
    client.patch(f"/api/admin/users/{target_id}/role", json={"role": "admin"}, headers=super_admin)
    assert audit(client, super_admin)["total"] == before


def test_super_admin_cannot_change_own_role(client: TestClient, super_admin: dict[str, str]):
    own = user_id(client, super_admin)
    response = client.patch(
        f"/api/admin/users/{own}/role", json={"role": "user"}, headers=super_admin
    )
    assert response.status_code == 400
    assert client.get("/api/auth/me", headers=super_admin).json()["role"] == "super_admin"


def test_role_change_rejects_unknown_role_and_account(
    client: TestClient, super_admin: dict[str, str]
):
    target = user_id(client, register(client, "mhs@ugm.ac.id"))
    bad = client.patch(
        f"/api/admin/users/{target}/role", json={"role": "raja"}, headers=super_admin
    )
    assert bad.status_code == 422
    missing = client.patch(
        "/api/admin/users/00000000-0000-0000-0000-000000000000/role",
        json={"role": "admin"},
        headers=super_admin,
    )
    assert missing.status_code == 404


def test_cli_role_change_is_logged_as_cli(client: TestClient, super_admin: dict[str, str]):
    entry = audit(client, super_admin)["items"][-1]
    assert entry["actor_email"] == "cli"
    assert entry["details"] == {"email": "super@ugm.ac.id", "from": "user", "to": "super_admin"}


def test_job_changes_are_logged_with_diff(client: TestClient, super_admin: dict[str, str]):
    job = client.post("/api/admin/jobs", json=NEW_JOB, headers=super_admin).json()
    changed = {**NEW_JOB, "title": "BI intern", "application_deadline": "2027-01-15"}
    client.put(f"/api/admin/jobs/{job['id']}", json=changed, headers=super_admin)
    client.put(f"/api/admin/jobs/{job['id']}", json=changed, headers=super_admin)  # tanpa perubahan
    client.patch(f"/api/admin/jobs/{job['id']}/status", json={"active": False}, headers=super_admin)
    client.patch(f"/api/admin/jobs/{job['id']}/status", json={"active": False}, headers=super_admin)

    page = audit(client, super_admin, category="job")
    assert page["total"] == 3
    deactivate, update, create = page["items"]
    assert create["action"] == "job.create" and create["target_id"] == job["id"]
    assert update["action"] == "job.update"
    assert update["details"]["changes"] == {
        "title": {"from": "Data analyst intern", "to": "BI intern"},
        "application_deadline": {"from": "2026-12-31", "to": "2027-01-15"},
    }
    assert deactivate["action"] == "job.deactivate"
    assert all(item["actor_email"] == "super@ugm.ac.id" for item in page["items"])


def test_audit_log_paginates(client: TestClient, super_admin: dict[str, str]):
    for _ in range(3):
        client.post("/api/admin/jobs", json=NEW_JOB, headers=super_admin)
    page = audit(client, super_admin, limit=2, offset=0)
    assert page["total"] == 4 and len(page["items"]) == 2
    rest = audit(client, super_admin, limit=2, offset=2)
    assert len(rest["items"]) == 2
    assert {i["id"] for i in page["items"]}.isdisjoint({i["id"] for i in rest["items"]})
