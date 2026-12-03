import json
from io import BytesIO

import httpx
import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from pypdf import PdfWriter
from pypdf.generic import DecodedStreamObject, DictionaryObject, NameObject

from app.core.config import get_settings
from app.db import get_engine
from app.main import app

client = TestClient(app)
extraction = {"skills": ["Python", "Git"], "experience": ["Membuat API"], "education": []}
profile = {
    "name": "Alya",
    "campus": "UGM",
    "major": "Teknologi Informasi",
    "semester": 6,
    "career_interest": "Backend",
    "six_month_goal": "Magang",
}


@pytest.fixture(autouse=True)
def database(tmp_path, monkeypatch):
    url = f"sqlite:///{tmp_path / 'test.db'}"
    monkeypatch.setenv("DATABASE_URL", url)
    monkeypatch.setenv("JWT_SECRET", "tempa-test-secret-key-at-least-32-bytes")
    get_settings.cache_clear()
    command.upgrade(Config("alembic.ini"), "head")
    yield
    get_engine(url).dispose()
    get_engine.cache_clear()
    get_settings.cache_clear()


def auth_headers(email="alya@example.com"):
    registered = client.post(
        "/api/auth/register", json={"email": email, "password": "password-test"}
    )
    assert registered.status_code == 201
    return {"Authorization": f"Bearer {registered.json()['access_token']}"}


def sample_pdf():
    pdf = PdfWriter()
    page = pdf.add_blank_page(width=300, height=300)
    stream = DecodedStreamObject()
    stream.set_data(b"BT /F1 12 Tf 10 20 Td (Python Git) Tj ET")
    page[NameObject("/Contents")] = pdf._add_object(stream)
    page[NameObject("/Resources")] = DictionaryObject(
        {
            NameObject("/Font"): DictionaryObject(
                {
                    NameObject("/F1"): DictionaryObject(
                        {
                            NameObject("/Type"): NameObject("/Font"),
                            NameObject("/Subtype"): NameObject("/Type1"),
                            NameObject("/BaseFont"): NameObject("/Helvetica"),
                        }
                    )
                }
            )
        }
    )
    data = BytesIO()
    pdf.write(data)
    return data.getvalue()


def test_account_and_profile():
    assert client.get("/api/health").json() == {"status": "ok"}
    assert client.get("/api/profile").status_code == 401
    headers = auth_headers()
    assert client.get("/api/auth/me", headers=headers).json()["email"] == "alya@example.com"
    login = {"email": "ALYA@example.com", "password": "password-test"}
    assert client.post("/api/auth/register", json=login).status_code == 409
    assert client.post("/api/auth/login", json=login).status_code == 200
    assert client.post("/api/auth/login", json={**login, "password": "salah"}).status_code == 401
    assert client.get("/api/profile", headers=headers).status_code == 404
    assert client.put("/api/profile", headers=headers, json=profile).json() == profile
    updated = {**profile, "semester": 7}
    assert client.put("/api/profile", headers=headers, json=updated).json() == updated
    assert client.get("/api/profile", headers=headers).json() == updated


def test_cv_validation_confirmation_ownership_and_matching(monkeypatch):
    headers = auth_headers()
    other_user = auth_headers("other@example.com")
    monkeypatch.setenv("AZURE_OPENAI_ENDPOINT", "https://example.openai.azure.com")
    monkeypatch.setenv("AZURE_OPENAI_API_KEY", "test-key")
    monkeypatch.setenv("AZURE_OPENAI_CHAT_DEPLOYMENT", "chat-test")
    monkeypatch.setenv("AZURE_OPENAI_EMBEDDING_DEPLOYMENT", "embedding-test")
    get_settings.cache_clear()

    def post(url, *, headers, timeout, json: dict):
        assert headers == {"api-key": "test-key"}
        if url.endswith("/chat/completions"):
            assert json["messages"][1]["content"] == "Python Git"
            payload = {"choices": [{"message": {"content": extraction_json}}]}
        else:
            assert url.endswith("/embeddings")
            assert json["model"] == "embedding-test"
            payload = {
                "data": [{"index": 1, "embedding": [1, 0]}, {"index": 0, "embedding": [1, 0]}]
            }
        return httpx.Response(200, json=payload, request=httpx.Request("POST", url))

    extraction_json = json.dumps(extraction)
    monkeypatch.setattr("app.services.azure_ai.httpx.post", post)
    files = {"file": ("cv.pdf", sample_pdf(), "application/pdf")}
    bad = {"file": ("cv.pdf", b"not pdf", "application/pdf")}
    assert client.post("/api/cvs", headers=headers, files=bad).status_code == 422

    uploaded = client.post("/api/cvs", headers=headers, files=files)
    assert uploaded.status_code == 201, uploaded.text
    assert uploaded.json()["extracted"] == extraction
    cv_id = uploaded.json()["id"]
    path = f"/api/cvs/{cv_id}"
    assert client.get(path, headers=headers).status_code == 200
    assert client.get(path, headers=other_user).status_code == 404
    assert client.put(f"{path}/extraction", headers=other_user, json=extraction).status_code == 404
    assert client.get("/api/cvs", headers=other_user).json() == []
    assert client.get("/api/cvs", headers=headers).json()[0]["id"] == cv_id

    job = {
        "cv_id": cv_id,
        "title": "Backend Intern",
        "description": "Membuat API web.",
        "required_skills": ["python", "SQL", "PYTHON"],
    }
    assert client.post("/api/matches", headers=headers, json=job).status_code == 409
    confirmed = client.put(f"{path}/extraction", headers=headers, json=extraction)
    assert confirmed.json()["confirmed"] is True
    match = client.post("/api/matches", headers=headers, json=job)
    assert match.status_code == 200, match.text
    assert match.json()["score"] == 80
    assert match.json()["matched_skills"] == ["PYTHON"]
    assert match.json()["missing_skills"] == ["SQL"]


@pytest.mark.parametrize(
    ("extension", "upload_type", "forwarded_type"),
    [
        ("webm", "audio/webm; codecs=opus", "audio/webm"),
        ("wav", "audio/wav", "audio/wav"),
        ("wav", "audio/vnd.wave", "audio/wav"),
        ("wav", "audio/wave", "audio/wav"),
        ("wav", "audio/x-wav", "audio/wav"),
    ],
)
def test_speech_wires_locale_and_escapes_ssml(monkeypatch, extension, upload_type, forwarded_type):
    headers = auth_headers()
    request = {"text": "Python & SQL?"}
    files = {"file": (f"answer.{extension}", b"audio-demo", upload_type)}
    assert client.post("/api/speech/synthesis", headers=headers, json=request).status_code == 503
    assert (
        client.post("/api/speech/transcriptions", headers=headers, files=files).status_code == 503
    )

    monkeypatch.setenv("AZURE_SPEECH_ENDPOINT", "https://test.cognitiveservices.azure.com")
    monkeypatch.setenv("AZURE_SPEECH_REGION", "southeastasia")
    monkeypatch.setenv("AZURE_SPEECH_KEY", "speech-key")
    get_settings.cache_clear()

    def post(url, *, headers, **kwargs):
        assert headers["Ocp-Apim-Subscription-Key"] == "speech-key"
        if url.endswith("transcriptions:transcribe"):
            assert json.loads(kwargs["data"]["definition"]) == {"locales": ["id-ID"]}
            assert kwargs["files"]["audio"] == (
                f"answer.{extension}",
                b"audio-demo",
                forwarded_type,
            )
            return httpx.Response(200, json={"combinedPhrases": [{"text": "Saya memakai Python."}]})
        assert "Python &amp; SQL?" in kwargs["content"].decode()
        return httpx.Response(200, content=b"mp3-demo")

    monkeypatch.setattr("app.api.speech.azure_post", post)
    transcript = client.post("/api/speech/transcriptions", headers=headers, files=files)
    assert transcript.json() == {"text": "Saya memakai Python."}
    synthesis = client.post("/api/speech/synthesis", headers=headers, json=request)
    assert synthesis.headers["content-type"] == "audio/mpeg"
    assert synthesis.content == b"mp3-demo"


@pytest.mark.parametrize(
    "speech_observations", [None, "Tempo konsisten dan jeda antarkalimat jelas."]
)
def test_interview_evaluation_uses_available_evidence(monkeypatch, speech_observations):
    headers = auth_headers()
    path = "/api/interviews/evaluations"

    def complete(prompt, text):
        assert "Jangan menebak suara" in prompt
        assert json.loads(text)["speech_observations"] == speech_observations
        aspect = {"score": 3, "feedback": "Tambahkan alasan memilih pendekatan ini."}
        return json.dumps(
            {
                "structure": aspect,
                "relevance": aspect,
                "technical_depth": aspect,
                "measurable_results": aspect,
                "fluency": {"score": 4, "feedback": "Pertahankan jeda yang jelas."},
            }
        )

    monkeypatch.setattr("app.api.interview.request_json", complete)
    payload = {
        "job_title": "Backend Intern",
        "question": "Ceritakan proyek API yang pernah Anda buat.",
        "transcript": "Saya membuat API jadwal untuk tim kampus.",
        "speech_observations": speech_observations,
    }
    assert client.post(path, json=payload).status_code == 401
    response = client.post(path, headers=headers, json=payload)
    assert response.status_code == 200
    result = response.json()
    assert result["score"] == (80 if speech_observations else 75)
    assert result["assessed_aspects"] == (5 if speech_observations else 4)
    assert (result["aspects"]["fluency"] is None) == (speech_observations is None)


def test_interview_evaluation_rejects_invalid_model_output(monkeypatch):
    headers = auth_headers()
    monkeypatch.setattr("app.api.interview.request_json", lambda *_: '{"structure": 42}')
    response = client.post(
        "/api/interviews/evaluations",
        headers=headers,
        json={"job_title": "Backend Intern", "question": "Apa pengalamanmu?", "transcript": "API."},
    )
    assert response.status_code == 502


def test_curated_jobs_seed_filters_expired_applications(monkeypatch):
    from datetime import date

    monkeypatch.setattr("app.api.jobs.jakarta_today", lambda: date(2026, 12, 3))
    active = client.get("/api/jobs")
    assert active.status_code == 200
    assert len(active.json()) == 6
    assert all(job["organization"] == "Grab Indonesia" for job in active.json())

    response = client.get("/api/jobs", params={"include_archived": "true"})
    assert response.status_code == 200
    jobs = response.json()
    assert len(jobs) == len({job["id"] for job in jobs}) == 50
    assert all(job["source_url"].startswith("https://") and job["skill_tags"] for job in jobs)
    assert sum(job["skill_basis"] == "curator" for job in jobs) == 44

    monkeypatch.setattr("app.api.jobs.jakarta_today", lambda: date(2026, 12, 7))
    assert client.get("/api/jobs").json() == []
