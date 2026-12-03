from uuid import uuid4

from app.api.matching import MatchResult
from app.core.config import get_settings
from app.db import get_engine
from app.models import User
from tests.conftest import register

JOB = {
    "title": "Magang Data",
    "organization": "Perusahaan Contoh",
    "location": "Jakarta",
    "description": "Mengolah data.",
    "required_skills": ["SQL", "Python"],
    "source_url": None,
}
RESULT = MatchResult(
    score=64,
    semantic_similarity=0.73,
    skill_overlap=0.5,
    matched_skills=["Python"],
    missing_skills=["SQL"],
    recommendations=["Latih SQL melalui proyek kecil."],
)


def test_match_result_is_saved_per_job_and_cleared_on_edit(client, monkeypatch):
    owner = register(client)
    other = register(client, "other@ugm.ac.id")
    monkeypatch.setattr("app.api.personal_jobs.match", lambda *_: RESULT)
    job = client.post("/api/my-jobs", headers=owner, json=JOB).json()
    assert job["last_match"] is None

    cv_id = str(uuid4())
    response = client.post(f"/api/my-jobs/{job['id']}/match", headers=owner, json={"cv_id": cv_id})
    assert response.status_code == 200
    assert response.json() == RESULT.model_dump()

    saved = client.get("/api/my-jobs", headers=owner).json()[0]["last_match"]
    assert saved["score"] == 64 and saved["missing_skills"] == ["SQL"]
    assert saved["cv_id"] == cv_id and saved["analyzed_at"]
    detail = client.get(f"/api/my-jobs/{job['id']}", headers=owner).json()
    assert detail["last_match"]["score"] == 64
    assert client.get(f"/api/my-jobs/{job['id']}", headers=other).status_code == 404
    assert client.get("/api/my-jobs", headers=other).json() == []

    applied = client.patch(
        f"/api/my-jobs/{job['id']}/status", headers=owner, json={"status": "applied"}
    )
    assert applied.json()["last_match"]["score"] == 64

    edited = client.put(
        f"/api/my-jobs/{job['id']}", headers=owner, json={**JOB, "description": "Baru."}
    )
    assert edited.status_code == 200 and edited.json()["last_match"] is None


def test_admin_report_list_names_the_reporter(client):
    owner = register(client)
    admin = register(client, "boss@ugm.ac.id")
    with get_engine(get_settings().database_url).begin() as conn:
        conn.execute(
            User.__table__.update().where(User.email == "boss@ugm.ac.id").values(role="admin")
        )
        conn.execute(
            User.__table__.update().where(User.email != "boss@ugm.ac.id").values(full_name="Raka")
        )
    job = client.post("/api/my-jobs", headers=owner, json=JOB).json()
    client.post(f"/api/my-jobs/{job['id']}/report", headers=owner, json={"reason": "Tautan mati."})

    reports = client.get("/api/admin/job-reports", headers=admin).json()
    assert len(reports) == 1
    me = client.get("/api/auth/me", headers=owner).json()
    assert reports[0]["reporter_email"] == me["email"]
    assert reports[0]["reporter_name"] == "Raka"
    assert reports[0]["catalog_id"] is None
