import math
import unicodedata
from uuid import UUID

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, ConfigDict, Field

from app.api.auth import CurrentUser
from app.api.cv import CVData, Skill, get_owned_cv
from app.db import Db
from app.services.azure_ai import embed_pair

router = APIRouter(prefix="/matches", tags=["matching"])


class JobRequirements(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    cv_id: UUID
    title: str = Field(min_length=1, max_length=200)
    description: str = Field(min_length=1, max_length=3500)
    required_skills: list[Skill] = Field(min_length=1, max_length=30)


class MatchResult(BaseModel):
    score: int
    semantic_similarity: float
    skill_overlap: float
    matched_skills: list[str]
    missing_skills: list[str]
    recommendations: list[str]


def normalize(skill: str) -> str:
    return " ".join(unicodedata.normalize("NFKC", skill).casefold().split())


@router.post("", response_model=MatchResult)
def match(data: JobRequirements, user: CurrentUser, db: Db) -> MatchResult:
    cv = get_owned_cv(db, user.id, data.cv_id)
    if not cv.confirmed:
        raise HTTPException(409, "Konfirmasi hasil ekstraksi CV terlebih dahulu.")
    extracted = CVData.model_validate(cv.extracted)
    db.rollback()
    if not (extracted.skills or extracted.experience or extracted.education):
        raise HTTPException(422, "Lengkapi hasil ekstraksi CV sebelum matching.")

    required = {normalize(skill): skill for skill in data.required_skills}
    owned = {normalize(skill) for skill in extracted.skills}
    matched = [skill for key, skill in required.items() if key in owned]
    missing = [skill for key, skill in required.items() if key not in owned]
    overlap = len(matched) / len(required)

    cv_text = "\n".join([*extracted.skills, *extracted.experience, *extracted.education])
    job_text = "\n".join([data.title, data.description, *required.values()])
    # Hanya data terstruktur yang sudah dikonfirmasi, tanpa identitas profil.
    cv_vector, job_vector = embed_pair(cv_text[:14_000], job_text)
    similarity = min(
        1.0,
        max(
            0.0,
            math.sumprod(cv_vector, job_vector)
            / (math.hypot(*cv_vector) * math.hypot(*job_vector)),
        ),
    )
    return MatchResult(
        score=round(100 * (0.6 * similarity + 0.4 * overlap)),
        semantic_similarity=round(similarity, 4),
        skill_overlap=round(overlap, 4),
        matched_skills=matched,
        missing_skills=missing,
        recommendations=[
            f"Latih {skill} melalui proyek kecil dan dokumentasikan hasilnya." for skill in missing
        ],
    )
