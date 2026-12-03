import httpx
import pytest
from fastapi import HTTPException

from app.services import azure_ai


@pytest.fixture
def replies(monkeypatch):
    queue: list[httpx.Response] = []
    sleeps: list[float] = []
    monkeypatch.setattr(azure_ai.httpx, "post", lambda *a, **k: queue.pop(0))
    monkeypatch.setattr(azure_ai.time, "sleep", sleeps.append)
    return queue, sleeps


def test_transient_server_error_is_retried(replies):
    queue, sleeps = replies
    queue += [httpx.Response(500, json={"error": {}}), httpx.Response(200, json={"ok": True})]
    assert azure_ai.azure_post("https://azure.test", headers={}).json() == {"ok": True}
    assert sleeps == [0.6]


def test_rate_limit_honours_retry_after(replies):
    queue, sleeps = replies
    queue += [httpx.Response(429, headers={"retry-after": "2"}), httpx.Response(200)]
    assert azure_ai.azure_post("https://azure.test", headers={}).status_code == 200
    assert sleeps == [2.0]


def test_persistent_errors_give_clear_reason(replies):
    queue, sleeps = replies
    queue += [httpx.Response(500)] * 3
    with pytest.raises(HTTPException) as server:
        azure_ai.azure_post("https://azure.test", headers={})
    assert server.value.status_code == 502 and "gangguan sementara" in server.value.detail
    assert sleeps == [0.6, 1.5]

    queue += [httpx.Response(429)] * 3
    with pytest.raises(HTTPException) as quota:
        azure_ai.azure_post("https://azure.test", headers={})
    assert quota.value.status_code == 503

    queue.append(httpx.Response(400))
    with pytest.raises(HTTPException) as rejected:
        azure_ai.azure_post("https://azure.test", headers={})
    assert rejected.value.status_code == 502 and len(queue) == 0
