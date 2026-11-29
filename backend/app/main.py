from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

import app.models  # noqa: F401
from app.core.config import Settings
from app.core.errors import register_error_handlers
from app.modules.app_settings.router import router as settings_router
from app.modules.applications.router import router as applications_router
from app.modules.company_sources.router import router as company_sources_router
from app.modules.documents.router import router as documents_router
from app.modules.job_search.router import router as job_search_router
from app.modules.jobs.router import router as jobs_router
from app.modules.profile.router import router as profile_router

app = FastAPI(title="JobHunter API", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=Settings().cors_origins,
    allow_methods=["*"],
    allow_headers=["*"],
)
register_error_handlers(app)


@app.get("/health", tags=["health"])
def health():
    return {"status": "ok"}


for _router in (jobs_router, company_sources_router, job_search_router, applications_router, profile_router, documents_router, settings_router):
    app.include_router(_router, prefix="/api")
