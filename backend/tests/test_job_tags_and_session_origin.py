"""Jenis pekerjaan + mode kerja lowongan (migrasi 0010) dan lowongan asal sesi (Figma 16)."""

import json

import pytest
from fastapi.testclient import TestClient

from app.admin_cli import main as admin_cli
from tests.conftest import register
from tests.test_admin_jobs import NEW_JOB

QUESTIONS = json.dumps({"questions": [f"Pertanyaan teknis {n}?" for n in range(1, 9)]})


@pytest.fixture
def admin(client: TestClient) -> dict[str, str]:
    headers = register(client, "admin@ugm.ac.id")
    assert admin_cli(["set-role", "admin@ugm.ac.id", "admin"]) == 0
    return headers


@pytest.fixture
def prompts(monkeypatch: pytest.MonkeyPatch) -> list[str]:
    seen: list[str] = []

    def fake(_prompt: str, context: str) -> str:
        seen.append(context)
        return QUESTIONS

    monkeypatch.setattr("app.api.interview_sessions.request_json", fake)
    return seen


def test_seeded_catalog_jobs_are_internships_with_unknown_mode(client: TestClient):
    jobs = client.get("/api/jobs", params={"include_archived": True}).json()
    assert jobs
    assert {job["employment_type"] for job in jobs} == {"Internship"}
    assert {job["work_mode"] for job in jobs} == {""}


def test_admin_sets_tags_and_saved_copy_keeps_them(client: TestClient, admin: dict[str, str]):
    body = {**NEW_JOB, "employment_type": "Full-time", "work_mode": "Hybrid"}
    job = client.post("/api/admin/jobs", json=body, headers=admin).json()
    assert (job["employment_type"], job["work_mode"]) == ("Full-time", "Hybrid")

    bad = client.post("/api/admin/jobs", json={**body, "work_mode": "Kantor"}, headers=admin)
    assert bad.status_code == 422

    student = register(client)
    saved = client.post(
        f"/api/my-jobs/from-catalog/{job['id']}", json={"status": "saved"}, headers=student
    ).json()
    assert (saved["employment_type"], saved["work_mode"]) == ("Full-time", "Hybrid")


def test_personal_job_tags_and_extraction_ignores_unknown_values(client, monkeypatch):
    owner = register(client)
    created = client.post(
        "/api/my-jobs",
        headers=owner,
        json={"title": "Magang QA", "employment_type": "Internship", "work_mode": "Remote"},
    ).json()
    assert (created["employment_type"], created["work_mode"]) == ("Internship", "Remote")
    blank = client.post("/api/my-jobs", headers=owner, json={"title": "Tanpa tag"}).json()
    assert (blank["employment_type"], blank["work_mode"]) == ("", "")

    excerpt = {
        "title": "Magang Data",
        "organization": "PT Contoh",
        "location": "Jakarta",
        "description": "Analisis data.",
        "required_skills": ["SQL"],
        "employment_type": "Magang",
        "work_mode": "Hybrid",
    }
    monkeypatch.setattr("app.api.personal_jobs.request_json", lambda *_: json.dumps(excerpt))
    extracted = client.post(
        "/api/my-jobs/extract", headers=owner, json={"text": "Magang Data memakai SQL di Jakarta."}
    )
    assert extracted.status_code == 200
    assert (extracted.json()["employment_type"], extracted.json()["work_mode"]) == ("", "Hybrid")


def test_session_from_catalog_job_copies_job_details(client, admin, prompts):
    job = client.post(
        "/api/admin/jobs", json={**NEW_JOB, "work_mode": "Office"}, headers=admin
    ).json()
    student = register(client)
    created = client.post(
        "/api/interviews/sessions",
        headers=student,
        json={"job_title": job["title"], "catalog_id": job["id"]},
    )
    assert created.status_code == 201, created.text
    session = created.json()
    assert session["organization"] == "PT Contoh Data"
    assert session["location"] == "Yogyakarta"
    assert (session["employment_type"], session["work_mode"]) == ("Internship", "Office")
    assert session["catalog_id"] == job["id"]
    assert session["personal_job_id"] is None
    assert "Perusahaan: PT Contoh Data" in prompts[-1]

    listed = client.get("/api/interviews/sessions", headers=student).json()
    assert listed[0]["organization"] == "PT Contoh Data"

    missing = client.post(
        "/api/interviews/sessions",
        headers=student,
        json={"job_title": "X", "catalog_id": "tidak-ada"},
    )
    assert missing.status_code == 404


def test_session_from_personal_job_is_owner_only_and_survives_deletion(client, prompts):
    owner = register(client)
    other = register(client, "other@ugm.ac.id")
    job = client.post(
        "/api/my-jobs",
        headers=owner,
        json={"title": "Magang QA", "organization": "PT Uji", "work_mode": "Remote"},
    ).json()

    stolen = client.post(
        "/api/interviews/sessions",
        headers=other,
        json={"job_title": "Magang QA", "personal_job_id": job["id"]},
    )
    assert stolen.status_code == 404
    assert prompts == []

    session = client.post(
        "/api/interviews/sessions",
        headers=owner,
        json={"job_title": "Magang QA", "personal_job_id": job["id"]},
    ).json()
    assert session["personal_job_id"] == job["id"]
    assert (session["organization"], session["work_mode"]) == ("PT Uji", "Remote")

    assert client.delete(f"/api/my-jobs/{job['id']}", headers=owner).status_code == 204
    kept = client.get(f"/api/interviews/sessions/{session['id']}", headers=owner).json()
    assert kept["personal_job_id"] is None
    assert kept["organization"] == "PT Uji"


def test_free_position_session_has_no_origin(client, prompts):
    owner = register(client)
    session = client.post(
        "/api/interviews/sessions", headers=owner, json={"job_title": "Analis Data"}
    ).json()
    assert session["organization"] == ""
    assert session["catalog_id"] is None and session["personal_job_id"] is None
