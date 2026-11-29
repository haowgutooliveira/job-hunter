"""Imports every model so Base.metadata (used by Alembic and tests) is complete."""
from app.modules.app_settings.models import AppSetting  # noqa: F401
from app.modules.applications.models import Application, StatusHistory  # noqa: F401
from app.modules.company_sources.models import CompanySource  # noqa: F401
from app.modules.documents.models import Document  # noqa: F401
from app.modules.jobs.models import Job  # noqa: F401
from app.modules.profile.models import Profile  # noqa: F401
