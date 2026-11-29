from typing import List

import httpx

from app.modules.job_search.connectors.base import ConnectorError, get_json
from app.modules.job_search.normalize import NormalizedJob, infer_work_model, parse_datetime

URL = "https://api.lever.co/v0/postings/{token}"


def fetch_jobs(token: str, client: httpx.Client) -> List[NormalizedJob]:
    data = get_json(client, URL.format(token=token), params={"mode": "json"})
    if not isinstance(data, list):
        raise ConnectorError("INVALID_RESPONSE", "Resposta inesperada da fonte.")
    jobs = []
    for item in data:
        if not isinstance(item, dict) or not item.get("id") or not item.get("text") or not item.get("hostedUrl"):
            continue
        categories = item.get("categories") if isinstance(item.get("categories"), dict) else {}
        location = categories.get("location")
        jobs.append(
            NormalizedJob(
                external_id=str(item["id"]),
                title=item["text"],
                url=item["hostedUrl"],
                source="LEVER",
                location=location,
                work_model=infer_work_model(item.get("workplaceType"), location),
                description=(item.get("descriptionPlain") or "").strip() or None,
                posted_at=parse_datetime(item.get("createdAt")),
            )
        )
    return jobs
