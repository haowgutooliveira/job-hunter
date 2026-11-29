from typing import List, Optional

from app.modules.job_search.normalize import NormalizedJob, fold


def matches(job: NormalizedJob, keywords: Optional[List[str]], location: Optional[str], work_model: Optional[str]) -> bool:
    terms = [fold(k).strip() for k in (keywords or []) if k and k.strip()]
    if terms and not any(t in fold(job.title) for t in terms):
        return False
    if location and location.strip() and fold(location).strip() not in fold(job.location or ""):
        return False
    if work_model and job.work_model not in ("UNKNOWN", work_model):
        return False
    return True
