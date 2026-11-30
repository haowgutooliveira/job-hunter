import re
from typing import List, NamedTuple, Optional

from app.modules.jobs.parsing import fold, html_to_text, infer_work_model

MAX_TEXT_LENGTH = 50_000
_MAX_TITLE_LENGTH = 100

_LABELS = {
    "title": ("cargo", "vaga", "titulo", "posicao", "position", "job title"),
    "company": ("empresa", "company", "organizacao"),
    "location": ("local", "localizacao", "localidade", "location", "cidade"),
    "work": ("modelo", "modalidade", "regime", "formato"),
}
_LABEL_LINE = re.compile(r"^\s*([^:\-–\n]{2,25}?)\s*[:\-–]\s*(\S.*)$")
_URL = re.compile(r"https?://[^\s<>\"']+")
_AMOUNT = r"(\d{1,3}(?:\.\d{3})+|\d+)(?:,\d{1,2})?"
_SALARY = re.compile(
    rf"R\$\s*{_AMOUNT}\s*(?:a|à|até|-|–|e)\s*(?:R\$\s*)?{_AMOUNT}", re.IGNORECASE
)


class ParsedJob(NamedTuple):
    title: Optional[str]
    company: Optional[str]
    location: Optional[str]
    work_model: str
    salary_min: Optional[int]
    salary_max: Optional[int]
    salary_currency: Optional[str]
    url: Optional[str]
    description: str
    missing: List[str]


def _labelled(lines: List[str]) -> dict:
    found: dict = {}
    for line in lines:
        m = _LABEL_LINE.match(line)
        if not m:
            continue
        label = fold(m.group(1)).strip()
        for field, names in _LABELS.items():
            if label in names and field not in found:
                found[field] = m.group(2).strip()
    return found


def _to_int(amount: str) -> int:
    return int(amount.replace(".", ""))


def parse_job_text(raw: str) -> ParsedJob:
    """Extração determinística de uma vaga colada. Nunca falha por campo ausente."""
    if len(raw) > MAX_TEXT_LENGTH:
        raise ValueError("text too long")
    text = html_to_text(raw) or ""
    lines = text.splitlines()
    fields = _labelled(lines)

    title = fields.get("title")
    company = fields.get("company")
    location = fields.get("location")

    if not title and lines:
        first = lines[0]
        if (
            len(first) <= _MAX_TITLE_LENGTH
            and not _LABEL_LINE.match(first)
            and not _URL.search(first)
        ):
            title = first
            # Formato LinkedIn: 2ª linha "Empresa · Local"
            if len(lines) > 1 and " · " in lines[1] and not company:
                company, _, loc = (p.strip() for p in lines[1].partition(" · "))
                location = location or loc or None

    work_model = infer_work_model(fields.get("work"), location)
    if work_model == "UNKNOWN":
        work_model = infer_work_model(None, text)

    salary_min = salary_max = salary_currency = None
    m = _SALARY.search(text)
    if m:
        lo, hi = sorted((_to_int(m.group(1)), _to_int(m.group(2))))
        salary_min, salary_max, salary_currency = lo, hi, "BRL"

    url_match = _URL.search(text)
    url = url_match.group(0).rstrip(".,;:)") if url_match else None

    values = {
        "title": title,
        "company": company,
        "location": location,
        "work_model": None if work_model == "UNKNOWN" else work_model,
        "salary": salary_min,
        "url": url,
    }
    missing = [name for name, value in values.items() if not value]
    return ParsedJob(
        title, company, location, work_model, salary_min, salary_max, salary_currency, url, text, missing
    )
