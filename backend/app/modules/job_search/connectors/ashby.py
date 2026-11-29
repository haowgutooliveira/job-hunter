from typing import List

import httpx

from app.modules.job_search.connectors.base import ConnectorError, get_json
from app.modules.job_search.normalize import NormalizedJob, infer_work_model, parse_datetime

URL = "https://api.ashbyhq.com/posting-api/job-board/{token}"


def _salary(item: dict):
    comp = item.get("compensation")
    if not isinstance(comp, dict):
        return None, None, None
    for c in comp.get("summaryComponents") or []:
        if isinstance(c, dict) and c.get("compensationType") == "Salary":
            lo, hi, cur = c.get("minValue"), c.get("maxValue"), c.get("currencyCode")
            lo = int(lo) if isinstance(lo, (int, float)) else None
            hi = int(hi) if isinstance(hi, (int, float)) else None
            if lo is not None and hi is not None and lo > hi:
                return None, None, None
            cur = cur if isinstance(cur, str) and len(cur) == 3 else None
            return lo, hi, cur
    return None, None, None


def fetch_jobs(token: str, client: httpx.Client) -> List[NormalizedJob]:
    data = get_json(client, URL.format(token=token), params={"includeCompensation": "true"})
    if not isinstance(data, dict) or not isinstance(data.get("jobs"), list):
        raise ConnectorError("INVALID_RESPONSE", "Resposta inesperada da fonte.")
    jobs = []
    for item in data["jobs"]:
        if not isinstance(item, dict) or not item.get("id") or not item.get("title") or not item.get("jobUrl"):
            continue
        location = item.get("location") if isinstance(item.get("location"), str) else None
        work_model = "REMOTE" if item.get("isRemote") is True else infer_work_model(item.get("workplaceType"), location)
        lo, hi, cur = _salary(item)
        jobs.append(
            NormalizedJob(
                external_id=str(item["id"]),
                title=item["title"],
                url=item["jobUrl"],
                source="ASHBY",
                location=location,
                work_model=work_model,
                description=(item.get("descriptionPlain") or "").strip() or None,
                posted_at=parse_datetime(item.get("publishedAt")),
                salary_min=lo,
                salary_max=hi,
                salary_currency=cur if lo is not None or hi is not None else None,
            )
        )
    return jobs
