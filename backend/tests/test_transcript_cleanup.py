import json

from fastapi.testclient import TestClient

from app.api.interview import AnswerEvaluation, RubricResult
from app.api.speech import Transcript
from tests.conftest import register

RAW = "saya cek nilai kosong dan skl duplikat, lalu isi dengan koalisi"
FIXED = "Saya cek nilai kosong dan SQL duplikat, lalu isi dengan COALESCE."


def start_session(client: TestClient, monkeypatch, cleanup):
    owner = register(client)
    questions = json.dumps({"questions": [f"Pertanyaan SQL {n}?" for n in range(1, 9)]})
    seen = []

    def fake_request(prompt, text):
        if "speech-to-text" in prompt:
            seen.append(json.loads(text))
            return cleanup
        return questions

    monkeypatch.setattr("app.api.interview_sessions.request_json", fake_request)
    created = client.post(
        "/api/interviews/sessions", headers=owner, json={"job_title": "Magang Data"}
    )
    return owner, f"/api/interviews/sessions/{created.json()['id']}", seen


def test_cleanup_fixes_misheard_terms_with_question_context(client, monkeypatch):
    owner, url, seen = start_session(client, monkeypatch, json.dumps({"transcript": FIXED}))
    response = client.post(
        f"{url}/answers/1/transcript-cleanup", headers=owner, json={"transcript": RAW}
    )
    assert response.status_code == 200 and response.json() == {"transcript": FIXED}
    assert seen == [
        {
            "job_title": "Magang Data",
            "session_questions": [f"Pertanyaan SQL {n}?" for n in range(1, 9)],
            "question": "Pertanyaan SQL 1?",
            "transcript": RAW,
        }
    ]
    # Berlaku untuk setiap nomor pertanyaan, bukan hanya pertanyaan pertama.
    seen.clear()
    response = client.post(
        f"{url}/answers/8/transcript-cleanup", headers=owner, json={"transcript": RAW}
    )
    assert response.json() == {"transcript": FIXED}
    assert seen[0]["question"] == "Pertanyaan SQL 8?"
    other = register(client, "lain@ugm.ac.id")
    assert (
        client.post(
            f"{url}/answers/1/transcript-cleanup", headers=other, json={"transcript": RAW}
        ).status_code
        == 404
    )


def test_cleanup_keeps_original_when_ai_rewrites_or_fails(client, monkeypatch):
    rewritten = json.dumps({"transcript": RAW + " Saya juga ahli machine learning." * 3})
    owner, url, _ = start_session(client, monkeypatch, rewritten)
    response = client.post(
        f"{url}/answers/1/transcript-cleanup", headers=owner, json={"transcript": RAW}
    )
    assert response.json() == {"transcript": RAW}

    monkeypatch.setattr("app.api.interview_sessions.request_json", lambda *_: "bukan json")
    response = client.post(
        f"{url}/answers/1/transcript-cleanup", headers=owner, json={"transcript": RAW}
    )
    assert response.json() == {"transcript": RAW}


def test_audio_answer_is_cleaned_before_evaluation(client, monkeypatch):
    owner, url, _ = start_session(client, monkeypatch, json.dumps({"transcript": FIXED}))
    monkeypatch.setattr("app.api.interview_sessions.transcribe", lambda *_: Transcript(text=RAW))
    evaluated = []
    rubric = RubricResult.model_validate(
        {
            name: {"score": 3, "feedback": "Baik."}
            for name in ("structure", "relevance", "technical_depth", "measurable_results")
        }
        | {"fluency": None}
    )

    def fake_evaluate(data):
        evaluated.append(data.transcript)
        return AnswerEvaluation(score=75, assessed_aspects=4, aspects=rubric)

    monkeypatch.setattr("app.api.interview_sessions.evaluate", fake_evaluate)
    audio = client.put(
        f"{url}/answers/1/audio",
        headers=owner,
        files={"file": ("jawaban.wav", b"wav", "audio/wav")},
    )
    assert audio.status_code == 200
    assert evaluated == [FIXED]
    assert audio.json()["answers"][0]["transcript"] == FIXED
