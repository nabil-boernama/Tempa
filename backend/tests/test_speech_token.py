import httpx

from app.core.config import get_settings


def auth_headers(client, email="token@example.com"):
    registered = client.post(
        "/api/auth/register", json={"email": email, "password": "password-test"}
    )
    return {"Authorization": f"Bearer {registered.json()['access_token']}"}


def test_speech_token_requires_login_and_config(client, monkeypatch):
    assert client.post("/api/speech/token").status_code == 401
    headers = auth_headers(client)
    for name in ("AZURE_SPEECH_REGION", "AZURE_SPEECH_KEY"):
        monkeypatch.delenv(name, raising=False)
    get_settings.cache_clear()
    assert client.post("/api/speech/token", headers=headers).status_code == 503


def test_speech_token_is_issued_without_exposing_key(client, monkeypatch):
    headers = auth_headers(client)
    monkeypatch.setenv("AZURE_SPEECH_REGION", "southeastasia")
    monkeypatch.setenv("AZURE_SPEECH_KEY", "speech-key")
    get_settings.cache_clear()
    calls = []

    def post(url, *, headers, **kwargs):
        calls.append(url)
        assert headers["Ocp-Apim-Subscription-Key"] == "speech-key"
        return httpx.Response(200, text="token-sementara\n")

    monkeypatch.setattr("app.api.speech.azure_post", post)
    response = client.post("/api/speech/token", headers=headers)
    assert response.status_code == 200
    assert response.json() == {"token": "token-sementara", "region": "southeastasia"}
    assert "speech-key" not in response.text
    assert calls == ["https://southeastasia.api.cognitive.microsoft.com/sts/v1.0/issueToken"]

    monkeypatch.setattr("app.api.speech.azure_post", lambda url, **_: httpx.Response(200, text=" "))
    assert client.post("/api/speech/token", headers=headers).status_code == 502
