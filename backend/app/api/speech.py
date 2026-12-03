import json
import re
from typing import Annotated
from xml.sax.saxutils import escape

from fastapi import APIRouter, File, HTTPException, Response, UploadFile
from pydantic import BaseModel, ConfigDict, Field

from app.api.auth import CurrentUser
from app.core.config import get_settings
from app.services.azure_ai import azure_post

router = APIRouter(prefix="/speech", tags=["speech"])
audio_types = {
    "audio/webm": "webm",
    "video/webm": "webm",
    "audio/ogg": "ogg",
    "audio/wav": "wav",
    "audio/mp4": "mp4",
    "audio/mpeg": "mp3",
}
max_audio_size = 5 * 1024 * 1024


class QuestionText(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    text: str = Field(min_length=1, max_length=1000)


class Transcript(BaseModel):
    text: str


class SpeechToken(BaseModel):
    token: str
    region: str


@router.post("/transcriptions", response_model=Transcript)
def transcribe(user: CurrentUser, file: Annotated[UploadFile, File()]) -> Transcript:
    content_type = (file.content_type or "").split(";", 1)[0].strip().lower()
    if content_type in {"audio/vnd.wave", "audio/wave", "audio/x-wav"}:
        content_type = "audio/wav"
    extension = audio_types.get(content_type)
    if extension is None:
        raise HTTPException(415, "Format audio tidak didukung.")
    audio = file.file.read(max_audio_size + 1)
    if not audio:
        raise HTTPException(422, "Rekaman kosong.")
    if len(audio) > max_audio_size:
        raise HTTPException(413, "Ukuran audio maksimal 5 MiB.")

    settings = get_settings()
    key = settings.azure_speech_key.get_secret_value()
    if not (settings.azure_speech_endpoint and key):
        raise HTTPException(503, "Transkripsi Azure Speech belum dikonfigurasi.")
    endpoint = str(settings.azure_speech_endpoint).rstrip("/")
    response = azure_post(
        f"{endpoint}/speechtotext/transcriptions:transcribe",
        headers={"Ocp-Apim-Subscription-Key": key},
        params={"api-version": "2025-10-15"},
        files={"audio": (f"answer.{extension}", audio, content_type)},
        data={"definition": json.dumps({"locales": ["id-ID"]})},
    )
    try:
        text = " ".join(phrase["text"] for phrase in response.json()["combinedPhrases"]).strip()
    except (KeyError, TypeError, ValueError) as exc:
        raise HTTPException(502, "Respons transkripsi tidak valid.") from exc
    if not text:
        raise HTTPException(422, "Ucapan tidak terdeteksi.")
    return Transcript(text=text)


@router.post(
    "/synthesis", response_class=Response, responses={200: {"content": {"audio/mpeg": {}}}}
)
def synthesize(data: QuestionText, user: CurrentUser) -> Response:
    settings = get_settings()
    key = settings.azure_speech_key.get_secret_value()
    region = settings.azure_speech_region
    if not key or not re.fullmatch(r"[a-z0-9-]+", region):
        raise HTTPException(503, "Sintesis Azure Speech belum dikonfigurasi.")
    if re.search(r"[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]", data.text):
        raise HTTPException(422, "Teks mengandung karakter yang tidak didukung.")
    ssml = (
        '<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="id-ID">'
        f'<voice name="id-ID-GadisNeural">{escape(data.text)}</voice></speak>'
    )
    response = azure_post(
        f"https://{region}.tts.speech.microsoft.com/cognitiveservices/v1",
        headers={
            "Ocp-Apim-Subscription-Key": key,
            "Content-Type": "application/ssml+xml",
            "X-Microsoft-OutputFormat": "audio-16khz-32kbitrate-mono-mp3",
            "User-Agent": "Tempa",
        },
        content=ssml.encode(),
    )
    return Response(
        response.content, media_type="audio/mpeg", headers={"Cache-Control": "no-store"}
    )


@router.post("/token", response_model=SpeechToken)
def issue_token(user: CurrentUser) -> SpeechToken:
    """Token Azure Speech berumur 10 menit untuk transkripsi streaming di browser.

    Kunci resource tidak pernah dikirim ke browser; browser hanya memegang token sementara ini.
    """
    settings = get_settings()
    key = settings.azure_speech_key.get_secret_value()
    region = settings.azure_speech_region
    if not key or not re.fullmatch(r"[a-z0-9-]+", region):
        raise HTTPException(503, "Azure Speech belum dikonfigurasi.")
    response = azure_post(
        f"https://{region}.api.cognitive.microsoft.com/sts/v1.0/issueToken",
        headers={"Ocp-Apim-Subscription-Key": key},
    )
    token = response.text.strip()
    if not token:
        raise HTTPException(502, "Token Azure Speech tidak valid.")
    return SpeechToken(token=token, region=region)
