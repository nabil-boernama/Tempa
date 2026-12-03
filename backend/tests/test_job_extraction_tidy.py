import json

from tests.conftest import register

posting = {"text": "Magang Analitik Data di Grab Jakarta, butuh SQL."}


def test_extraction_drops_overlong_skills_instead_of_failing(client, monkeypatch):
    owner = register(client)
    model_output = {
        "title": "Magang Analitik Data",
        "organization": "Grab",
        "location": "Jakarta",
        "description": "D" * 4000,
        "required_skills": ["SQL", "Mahasiswa tingkat akhir atau lulusan baru " * 5],
    }
    monkeypatch.setattr("app.api.personal_jobs.request_json", lambda *_: json.dumps(model_output))
    response = client.post("/api/my-jobs/extract", headers=owner, json=posting)
    assert response.status_code == 200, response.text
    assert response.json()["required_skills"] == ["SQL"]
    assert len(response.json()["description"]) == 3500


def test_extraction_still_rejects_wrong_types(client, monkeypatch):
    owner = register(client)
    model_output = {
        "title": "Magang Analitik Data",
        "organization": "Grab",
        "location": "Jakarta",
        "description": "Mengolah data.",
        "required_skills": ["SQL", 42],
        "salary": "rahasia",
    }
    monkeypatch.setattr("app.api.personal_jobs.request_json", lambda *_: json.dumps(model_output))
    response = client.post("/api/my-jobs/extract", headers=owner, json=posting)
    assert response.status_code == 502
