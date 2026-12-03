from collections.abc import Iterator
from pathlib import Path

import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient

from app.core.config import Settings, get_settings
from app.main import create_app
from app.services.blob_storage import StoredFileMissing, get_cv_storage

JWT_SECRET = "s" * 64
GOOGLE_CLIENT_ID = "tempa-test.apps.googleusercontent.com"


class FakeCVStorage:
    def __init__(self) -> None:
        self.files: dict[str, bytes] = {}

    def upload(self, name: str, data: bytes) -> None:
        assert name not in self.files
        self.files[name] = data

    def download(self, name: str) -> bytes:
        if name not in self.files:
            raise StoredFileMissing(name)
        return self.files[name]

    def delete(self, name: str) -> None:
        self.files.pop(name, None)


@pytest.fixture(autouse=True)
def isolated_settings(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> Iterator[None]:
    # Jangan membaca backend/.env milik pengembang (berisi kunci Azure asli).
    monkeypatch.setitem(Settings.model_config, "env_file", None)
    for name in (
        "AZURE_OPENAI_ENDPOINT",
        "AZURE_OPENAI_API_KEY",
        "AZURE_STORAGE_CONNECTION_STRING",
    ):
        monkeypatch.delenv(name, raising=False)
    monkeypatch.setenv("DATABASE_URL", f"sqlite:///{tmp_path / 'test.db'}")
    monkeypatch.setenv("JWT_SECRET", JWT_SECRET)
    monkeypatch.setenv("GOOGLE_CLIENT_ID", GOOGLE_CLIENT_ID)
    get_settings.cache_clear()
    command.upgrade(Config(str(Path(__file__).parents[1] / "alembic.ini")), "head")
    yield
    get_settings.cache_clear()


@pytest.fixture
def storage() -> FakeCVStorage:
    return FakeCVStorage()


@pytest.fixture
def client(storage: FakeCVStorage) -> TestClient:
    app = create_app()
    app.dependency_overrides[get_cv_storage] = lambda: storage
    return TestClient(app)


def register(client: TestClient, email: str = "mahasiswa@ugm.ac.id") -> dict[str, str]:
    response = client.post("/api/auth/register", json={"email": email, "password": "rahasia123"})
    assert response.status_code == 201, response.text
    return {"Authorization": f"Bearer {response.json()['access_token']}"}
