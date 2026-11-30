import re
from typing import List, NamedTuple, Optional

from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.modules.jobs.models import Job
from app.modules.jobs.parsing import fold
from app.modules.jobs.urls import normalize_url


class Duplicates(NamedTuple):
    exact: Optional[Job]
    similar: List[Job]


def _key(text: str) -> str:
    """Sem acento/caixa/pontuação e com espaços colapsados."""
    return " ".join(re.sub(r"[^a-z0-9]+", " ", fold(text)).split())


def find_duplicates(
    db: Session,
    *,
    title: Optional[str] = None,
    company: Optional[str] = None,
    url: Optional[str] = None,
    source: Optional[str] = None,
    external_id: Optional[str] = None,
) -> Duplicates:
    """Exata: mesma URL ou (fonte, ID). Similar: empresa e cargo equivalentes."""
    conditions = []
    if url:
        try:
            conditions.append(Job.url == normalize_url(url))
        except ValueError:
            pass
    if source and external_id:
        source = getattr(source, "value", source)
        conditions.append((Job.source == source) & (Job.external_id == external_id))
    exact = db.scalars(select(Job).where(or_(*conditions)).order_by(Job.id)).first() if conditions else None

    similar: List[Job] = []
    if title and company and _key(title) and _key(company):
        wanted = (_key(title), _key(company))
        for job in db.scalars(select(Job).order_by(Job.id)):
            if exact is not None and job.id == exact.id:
                continue
            if (_key(job.title), _key(job.company)) == wanted:
                similar.append(job)
    return Duplicates(exact, similar)
