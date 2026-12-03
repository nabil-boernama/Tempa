import httpx
from fastapi import HTTPException

from app.core.config import get_settings


def azure_post(url: str, *, headers: dict[str, str], **kwargs) -> httpx.Response:
    try:
        response = httpx.post(url, headers=headers, timeout=45, **kwargs)
        response.raise_for_status()
    except httpx.TimeoutException as exc:
        raise HTTPException(504, "Layanan AI tidak merespons tepat waktu.") from exc
    except httpx.HTTPError as exc:
        raise HTTPException(502, "Layanan AI gagal memproses permintaan.") from exc
    return response


def openai_post(path: str, deployment: str, payload: dict) -> httpx.Response:
    settings = get_settings()
    key = settings.azure_openai_api_key.get_secret_value()
    if not (settings.azure_openai_endpoint and key and deployment):
        raise HTTPException(503, "Deployment Azure OpenAI belum dikonfigurasi.")
    endpoint = str(settings.azure_openai_endpoint).rstrip("/")
    return azure_post(
        f"{endpoint}/openai/v1/{path}",
        headers={"api-key": key},
        json={"model": deployment, **payload},
    )


def request_json(prompt: str, text: str) -> str:
    response = openai_post(
        "chat/completions",
        get_settings().azure_openai_chat_deployment,
        {
            "messages": [
                {"role": "system", "content": prompt},
                {"role": "user", "content": text},
            ],
            "response_format": {"type": "json_object"},
        },
    )
    try:
        content = response.json()["choices"][0]["message"]["content"]
        if not isinstance(content, str):
            raise ValueError
    except (KeyError, IndexError, TypeError, ValueError) as exc:
        raise HTTPException(502, "Respons JSON dari Azure OpenAI tidak valid.") from exc
    return content
