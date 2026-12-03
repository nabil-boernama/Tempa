from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import auth, cv, health, jobs, profile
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
    for router in (auth.router, profile.router, cv.router, jobs.router):
        app.include_router(router, prefix="/api")
    return app


app = create_app()
