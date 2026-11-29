from typing import List

import httpx

from app.modules.job_search.connectors.base import ConnectorError, get_json
from app.modules.job_search.normalize import NormalizedJob, html_to_text, infer_work_model, parse_datetime

URL = "https://boards-api.greenhouse.io/v1/boards/{token}/jobs"


def fetch_jobs(token: str, client: httpx.Client) -> List[NormalizedJob]:
    data = get_json(client, URL.format(token=token), params={"content": "true"})
    if not isinstance(data, dict) or not isinstance(data.get("jobs"), list):
        raise ConnectorError("INVALID_RESPONSE", "Resposta inesperada da fonte.")
    jobs = []
    for item in data["jobs"]:
        if not isinstance(item, dict) or not item.get("id") or not item.get("title") or not item.get("absolute_url"):
            continue
        location = (item.get("location") or {}).get("name") if isinstance(item.get("location"), dict) else None
        jobs.append(
            NormalizedJob(
                external_id=str(item["id"]),
                title=item["title"],
                url=item["absolute_url"],
                source="GREENHOUSE",
                location=location,
                work_model=infer_work_model(None, location),
                description=html_to_text(item.get("content")),
                posted_at=parse_datetime(item.get("updated_at")),
            )
        )
    return jobs
