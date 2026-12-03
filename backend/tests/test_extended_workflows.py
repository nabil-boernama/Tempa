import json

from fastapi import Response
from sqlalchemy import select

from app.api.interview import AnswerEvaluation, RubricResult
from app.api.speech import Transcript
from app.core.config import get_settings
from app.db import get_engine
from app.models import AccountAction, User
from tests.conftest import register


def test_extract_save_and_moderate_personal_job(client, monkeypatch):
    owner = register(client)
    other = register(client, "other@ugm.ac.id")
    excerpt = {
        "title": "Magang Backend",
        "organization": "Perusahaan Contoh",
        "location": "Yogyakarta",
        "description": "Mendukung pengembangan API.",
        "required_skills": ["Python", "Git"],
    }
    monkeypatch.setattr("app.api.personal_jobs.request_json", lambda *_: json.dumps(excerpt))
    extracted = client.post(
        "/api/my-jobs/extract",
        headers=owner,
        json={"text": "Magang Backend menggunakan Python dan Git."},
    )
    assert extracted.status_code == 200
    assert extracted.json() == {
        **excerpt,
        "source_url": None,
        "employment_type": "",
        "work_mode": "",
    }
    invalid_source = client.post(
        "/api/my-jobs/extract", headers=owner, json={"source_url": "http://example.org/jobs"}
    )
    assert invalid_source.status_code == 422

    saved = client.post("/api/my-jobs", headers=owner, json=extracted.json())
    assert saved.status_code == 201
    job_url = f"/api/my-jobs/{saved.json()['id']}"
    assert client.get(job_url, headers=other).status_code == 404
    assert (
        client.patch(job_url + "/status", headers=owner, json={"status": "applied"}).status_code
        == 200
    )
    assert client.get("/api/my-jobs?status=saved", headers=owner).json() == []
    assert (
        client.get("/api/my-jobs?status=applied", headers=owner).json()[0]["id"]
        == saved.json()["id"]
    )
    assert (
        client.post(
            job_url + "/report", headers=owner, json={"reason": "Tautan berubah."}
        ).status_code
        == 204
    )

    assert client.get("/api/admin/job-reports", headers=other).status_code == 403
    engine = get_engine(get_settings().database_url)
    with engine.begin() as conn:
        conn.execute(
            User.__table__.update().where(User.email == "other@ugm.ac.id").values(role="admin")
        )
    reports = client.get("/api/admin/job-reports", headers=other)
    assert reports.status_code == 200
    assert reports.json()[0]["job_id"] == saved.json()["id"]
    response = client.patch(
        f"/api/admin/job-reports/{saved.json()['id']}", headers=other, json={"resolved": True}
    )
    assert response.json() == {"resolved": True}
    assert client.get("/api/admin/job-reports", headers=other).json() == []

    catalog = client.get("/api/admin/jobs", headers=other).json()[0]
    catalog_url = f"/api/admin/jobs/{catalog['id']}/status"
    response = client.patch(catalog_url, headers=other, json={"active": False})
    assert response.status_code == 200 and response.json()["active"] is False
    assert client.get(f"/api/jobs/{catalog['id']}").status_code == 404
    assert catalog["id"] not in {
        job["id"] for job in client.get("/api/jobs?include_archived=true").json()
    }


def test_interview_full_session_is_owned_ordered_and_persistent(client, monkeypatch):
    owner = register(client)
    other = register(client, "other@ugm.ac.id")
    monkeypatch.setattr(
        "app.api.interview_sessions.request_json",
        lambda *_: json.dumps({"questions": [f"Pertanyaan teknis {n}?" for n in range(1, 9)]}),
    )
    rubric = RubricResult.model_validate(
        {
            "structure": {"score": 3, "feedback": "Urutan jelas."},
            "relevance": {"score": 4, "feedback": "Tepat sasaran."},
            "technical_depth": {"score": 2, "feedback": "Tambahkan contoh."},
            "measurable_results": {"score": 3, "feedback": "Beri hasil."},
            "fluency": None,
        }
    )
    monkeypatch.setattr(
        "app.api.interview_sessions.evaluate",
        lambda *_: AnswerEvaluation(score=75, assessed_aspects=4, aspects=rubric),
    )
    monkeypatch.setattr(
        "app.api.interview_sessions.synthesize",
        lambda *_: Response(content=b"mp3-test", media_type="audio/mpeg"),
    )
    monkeypatch.setattr(
        "app.api.interview_sessions.transcribe",
        lambda *_: Transcript(text="Jawaban audio contoh"),
    )
    sessions = "/api/interviews/sessions"
    created = client.post(sessions, headers=owner, json={"job_title": "Magang Backend"})
    assert created.status_code == 201
    assert created.json()["next_question"]["number"] == 1
    url = f"{sessions}/{created.json()['id']}"
    assert client.get(url, headers=other).status_code == 404
    assert (
        client.get(f"{url}/questions/1/audio", headers=owner).headers["content-type"]
        == "audio/mpeg"
    )
    assert (
        client.put(f"{url}/answers/2", headers=owner, json={"transcript": "Lompat"}).status_code
        == 409
    )
    audio = client.put(
        f"{url}/answers/1/audio",
        headers=owner,
        files={"file": ("jawaban.wav", b"wav-test", "audio/wav")},
    )
    assert (
        audio.status_code == 200
        and audio.json()["answers"][0]["transcript"] == "Jawaban audio contoh"
    )
    for number in range(2, 9):
        answer = client.put(
            f"{url}/answers/{number}", headers=owner, json={"transcript": "Jawaban contoh"}
        )
        assert answer.status_code == 200
    result = answer.json()
    assert result["answered"] == 8 and result["next_question"] is None
    assert result["report_card"]["overall_score"] == 75
    assert result["report_card"]["focus_areas"] == ["technical_depth"]
    replay = client.put(f"{url}/answers/8", headers=owner, json={"transcript": "Jawaban contoh"})
    assert replay.json() == result
    response = client.put(f"{url}/answers/8", headers=owner, json={"transcript": "Jawaban berbeda"})
    assert response.status_code == 409
    assert (
        client.get(sessions + "?job_title=magang backend", headers=owner).json()[0]["overall_score"]
        == 75
    )
    assert client.get(sessions, headers=other).json() == []


def test_verify_email_and_reset_password_are_single_use(client, monkeypatch):
    email = "mahasiswa@ugm.ac.id"
    headers = register(client, email)
    settings = get_settings()
    monkeypatch.setattr(settings, "smtp_host", "mail.example.org")
    monkeypatch.setattr(settings, "smtp_sender", "tempa@example.org")
    sent: list[tuple] = []
    monkeypatch.setattr(
        "app.api.account_actions.send_account_email", lambda *args: sent.append(args)
    )
    auth = "/api/auth"
    assert client.post(f"{auth}/email-verification/request", headers=headers).status_code == 202
    assert client.post(f"{auth}/email-verification/request", headers=headers).status_code == 202
    assert len(sent) == 1
    verify_token = sent[0][2]
    with get_engine(settings.database_url).connect() as conn:
        token_hash = conn.scalar(select(AccountAction.token_hash))
    assert token_hash != verify_token
    assert (
        client.post(f"{auth}/email-verification/confirm", json={"token": verify_token}).status_code
        == 204
    )
    assert (
        client.post(f"{auth}/email-verification/confirm", json={"token": verify_token}).status_code
        == 400
    )
    assert client.get(f"{auth}/me", headers=headers).json()["email_verified"] is True

    assert (
        client.post(
            f"{auth}/password-reset/request", json={"email": "unknown@ugm.ac.id"}
        ).status_code
        == 202
    )
    assert len(sent) == 1
    assert client.post(f"{auth}/password-reset/request", json={"email": email}).status_code == 202
    reset = {"token": sent[-1][2], "password": "new-password-123"}
    assert client.post(f"{auth}/password-reset/confirm", json=reset).status_code == 204
    assert client.post(f"{auth}/password-reset/confirm", json=reset).status_code == 400
    assert client.get(f"{auth}/me", headers=headers).status_code == 401
    assert (
        client.post(
            f"{auth}/login", json={"email": email, "password": reset["password"]}
        ).status_code
        == 200
    )
