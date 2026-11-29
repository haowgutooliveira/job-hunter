import httpx
from fastapi import APIRouter, Depends, Response
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.modules.job_search import service
from app.modules.job_search.deps import get_http_client
from app.modules.job_search.schemas import ImportUrlRequest, RunSearchRequest, RunSearchResponse
from app.modules.jobs.schemas import JobOut

router = APIRouter(prefix="/job-search", tags=["job-search"])


@router.post("/run", response_model=RunSearchResponse)
def run_search(data: RunSearchRequest, db: Session = Depends(get_db), client: httpx.Client = Depends(get_http_client)):
    return service.run_search(db, client, data)


@router.post("/import-url", response_model=JobOut, status_code=201)
def import_url(
    data: ImportUrlRequest,
    response: Response,
    db: Session = Depends(get_db),
    client: httpx.Client = Depends(get_http_client),
):
    job, created = service.import_url(db, client, data.url)
    response.status_code = 201 if created else 200
    return job
