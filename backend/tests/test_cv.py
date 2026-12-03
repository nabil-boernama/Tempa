import json

import pytest
from azure.core.exceptions import ServiceRequestError
from fastapi.testclient import TestClient

from app.api import cv as cv_api
from tests.conftest import FakeCVStorage, register

EXTRACTED = {"skills": ["Python", "SQL"], "experience": ["Asisten lab"], "education": ["UGM"]}


def make_pdf(text: str) -> bytes:
    """PDF satu halaman minimal dengan teks yang bisa diekstrak pypdf."""
    stream = f"BT /F1 12 Tf 72 720 Td ({text}) Tj ET".encode()
    objects = [
        b"<< /Type /Catalog /Pages 2 0 R >>",
        b"<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
        b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R"
        b" /Resources << /Font << /F1 5 0 R >> >> >>",
        b"<< /Length %d >>\nstream\n%s\nendstream" % (len(stream), stream),
        b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    ]
    out, offsets = bytearray(b"%PDF-1.4\n"), []
    for number, body in enumerate(objects, start=1):
        offsets.append(len(out))
        out += b"%d 0 obj\n%s\nendobj\n" % (number, body)
    xref = len(out)
    out += b"xref\n0 %d\n0000000000 65535 f \n" % (len(objects) + 1)
    out += b"".join(b"%010d 00000 n \n" % offset for offset in offsets)
    out += b"trailer\n<< /Size %d /Root 1 0 R >>\nstartxref\n%d\n%%%%EOF\n" % (
        len(objects) + 1,
        xref,
    )
    return bytes(out)


PDF = make_pdf("Python SQL Asisten lab UGM")


@pytest.fixture(autouse=True)
def fake_llm(monkeypatch: pytest.MonkeyPatch) -> list[str]:
    calls: list[str] = []

    def request_json(prompt: str, text: str) -> str:
        calls.append(text)
        return json.dumps(EXTRACTED)

    monkeypatch.setattr(cv_api, "request_json", request_json)
    return calls


def upload(client: TestClient, headers: dict, data: bytes = PDF, name: str = "CV Saya.pdf"):
    return client.post("/api/cvs", headers=headers, files={"file": (name, data, "application/pdf")})


def test_upload_stores_pdf_in_blob_not_database(
    client: TestClient, storage: FakeCVStorage, fake_llm: list[str]
):
    from sqlalchemy import select

    from app.core.config import get_settings
    from app.db import get_engine
    from app.models import CV

    headers = register(client)
    response = upload(client, headers)
    assert response.status_code == 201, response.text
    body = response.json()
    assert body["extracted"] == EXTRACTED and body["filename"] == "CV Saya.pdf"
    assert "Python SQL" in fake_llm[0]

    assert list(storage.files.values()) == [PDF]
    (blob_name,) = storage.files
    with get_engine(get_settings().database_url).connect() as connection:
        row = connection.execute(select(CV.blob_name, CV.pdf, CV.user_id)).one()
    assert row.blob_name == blob_name and row.pdf is None
    assert blob_name == f"{row.user_id}/{body['id']}.pdf"


def test_download_returns_original_pdf(client: TestClient):
    headers = register(client)
    cv_id = upload(client, headers).json()["id"]
    response = client.get(f"/api/cvs/{cv_id}/file", headers=headers)
    assert response.status_code == 200
    assert response.content == PDF
    assert response.headers["content-type"] == "application/pdf"
    assert "CV%20Saya.pdf" in response.headers["content-disposition"]
    assert response.headers["cache-control"] == "private, no-store"


def test_other_user_cannot_read_or_download_cv(client: TestClient):
    owner = register(client, "a@ugm.ac.id")
    stranger = register(client, "b@ugm.ac.id")
    cv_id = upload(client, owner).json()["id"]
    assert client.get(f"/api/cvs/{cv_id}", headers=stranger).status_code == 404
    assert client.get(f"/api/cvs/{cv_id}/file", headers=stranger).status_code == 404
    assert client.get("/api/cvs", headers=stranger).json() == []


def test_upload_requires_login(client: TestClient, storage: FakeCVStorage):
    assert upload(client, {}).status_code == 401
    assert storage.files == {}


@pytest.mark.parametrize(
    ("data", "status"),
    [
        (b"bukan pdf", 422),
        (b"%PDF-" + b"0" * (5 * 1024 * 1024), 413),
        (b"%PDF-1.4 rusak", 422),
    ],
)
def test_invalid_files_are_not_stored(
    client: TestClient, storage: FakeCVStorage, fake_llm: list[str], data: bytes, status: int
):
    headers = register(client)
    assert upload(client, headers, data).status_code == status
    assert storage.files == {} and fake_llm == []


def test_storage_failure_returns_502_and_saves_nothing(client: TestClient, storage, monkeypatch):
    def broken(name: str, data: bytes) -> None:
        raise ServiceRequestError("blob down")

    monkeypatch.setattr(storage, "upload", broken)
    headers = register(client)
    assert upload(client, headers).status_code == 502
    assert client.get("/api/cvs", headers=headers).json() == []


def test_missing_blob_returns_404(client: TestClient, storage: FakeCVStorage):
    headers = register(client)
    cv_id = upload(client, headers).json()["id"]
    storage.files.clear()
    assert client.get(f"/api/cvs/{cv_id}/file", headers=headers).status_code == 404


def test_upload_unavailable_without_storage_config(client: TestClient, fake_llm: list[str]):
    client.app.dependency_overrides.clear()
    headers = register(client)
    assert upload(client, headers).status_code == 503
    assert fake_llm == []  # Tidak memanggil Azure OpenAI jika file tidak bisa disimpan.


def test_confirm_extraction(client: TestClient):
    headers = register(client)
    cv_id = upload(client, headers).json()["id"]
    edited = {**EXTRACTED, "skills": ["Python", "FastAPI"]}
    response = client.put(f"/api/cvs/{cv_id}/extraction", headers=headers, json=edited)
    assert response.status_code == 200
    assert response.json()["confirmed"] is True
    assert response.json()["extracted"]["skills"] == ["Python", "FastAPI"]


def test_delete_cv_removes_row_and_blob(client: TestClient, storage: FakeCVStorage):
    headers = register(client)
    cv_id = upload(client, headers).json()["id"]
    assert client.delete(f"/api/cvs/{cv_id}", headers=headers).status_code == 204
    assert storage.files == {}
    assert client.get("/api/cvs", headers=headers).json() == []
    assert client.get(f"/api/cvs/{cv_id}", headers=headers).status_code == 404
    assert client.delete(f"/api/cvs/{cv_id}", headers=headers).status_code == 404


def test_other_user_cannot_delete_cv(client: TestClient, storage: FakeCVStorage):
    owner = register(client, "a@ugm.ac.id")
    stranger = register(client, "b@ugm.ac.id")
    cv_id = upload(client, owner).json()["id"]
    assert client.delete(f"/api/cvs/{cv_id}", headers=stranger).status_code == 404
    assert client.delete(f"/api/cvs/{cv_id}", headers={}).status_code == 401
    assert len(storage.files) == 1
    assert client.get(f"/api/cvs/{cv_id}", headers=owner).status_code == 200


def test_delete_keeps_cv_when_blob_delete_fails(client: TestClient, storage, monkeypatch):
    def broken(name: str) -> None:
        raise ServiceRequestError("blob down")

    headers = register(client)
    cv_id = upload(client, headers).json()["id"]
    monkeypatch.setattr(storage, "delete", broken)
    assert client.delete(f"/api/cvs/{cv_id}", headers=headers).status_code == 502
    assert client.get(f"/api/cvs/{cv_id}", headers=headers).status_code == 200
