import html
import re
import unicodedata
from dataclasses import dataclass
from datetime import datetime, timezone
from typing import Optional

from app.modules.jobs.urls import normalize_url


@dataclass
class NormalizedJob:
    external_id: str
    title: str
    url: str
    source: str
    location: Optional[str] = None
    work_model: str = "UNKNOWN"
    description: Optional[str] = None
    posted_at: Optional[datetime] = None
    salary_min: Optional[int] = None
    salary_max: Optional[int] = None
    salary_currency: Optional[str] = None


def fold(text: str) -> str:
    """Minúsculas e sem acentos, para comparações determinísticas."""
    decomposed = unicodedata.normalize("NFKD", text)
    return "".join(c for c in decomposed if not unicodedata.combining(c)).lower()


_BLOCK_END = re.compile(r"</(p|div|li|h[1-6]|ul|ol)>|<br\s*/?>", re.IGNORECASE)
_TAG = re.compile(r"<[^>]+>")


def html_to_text(raw: Optional[str]) -> Optional[str]:
    if not raw:
        return None
    text = html.unescape(raw)  # Greenhouse entrega o HTML escapado
    text = _BLOCK_END.sub("\n", text)
    text = _TAG.sub("", text)
    lines = [re.sub(r"[ \t]+", " ", line).strip() for line in text.splitlines()]
    result = "\n".join(line for line in lines if line)
    return result or None


def infer_work_model(structured: Optional[str], location_text: Optional[str]) -> str:
    for value in (structured, location_text):
        if not value:
            continue
        v = fold(value)
        if "remote" in v or "remoto" in v:
            return "REMOTE"
        if "hybrid" in v or "hibrid" in v:
            return "HYBRID"
        if "on-site" in v or "onsite" in v or "on site" in v or "presencial" in v:
            return "ONSITE"
    return "UNKNOWN"


def parse_datetime(value) -> Optional[datetime]:
    """ISO-8601 ou epoch em ms -> datetime UTC ingênuo (formato usado no banco)."""
    try:
        if isinstance(value, (int, float)):
            dt = datetime.fromtimestamp(value / 1000, tz=timezone.utc)
        elif isinstance(value, str) and value:
            dt = datetime.fromisoformat(value.replace("Z", "+00:00"))
        else:
            return None
    except (ValueError, OverflowError, OSError):
        return None
    if dt.tzinfo is not None:
        dt = dt.astimezone(timezone.utc).replace(tzinfo=None)
    return dt


def to_job_values(nj: NormalizedJob, company: str) -> dict:
    return {
        "title": nj.title.strip(),
        "company": company,
        "url": normalize_url(nj.url),
        "source": nj.source,
        "external_id": nj.external_id,
        "location": (nj.location or "").strip() or None,
        "work_model": nj.work_model,
        "description": nj.description,
        "salary_min": nj.salary_min,
        "salary_max": nj.salary_max,
        "salary_currency": nj.salary_currency,
        "posted_at": nj.posted_at,
    }
