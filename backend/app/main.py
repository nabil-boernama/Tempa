from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import (
    admin_jobs,
    admin_users,
    auth,
    cv,
    health,
    interview,
    jobs,
    matching,
    profile,
    speech,
)
from app.core.config import get_settings


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(title=settings.app_name)

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    app.include_router(health.router)
    app.include_router(health.router, prefix="/api")
    for router in (
        auth.router,
        profile.router,
        cv.router,
        matching.router,
        speech.router,
        interview.router,
        jobs.router,
        admin_jobs.router,
        admin_users.router,
    ):
        app.include_router(router, prefix="/api")
    return app


app = create_app()
