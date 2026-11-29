from dataclasses import dataclass
from urllib.parse import urlsplit


@dataclass
class ParsedJobUrl:
    source: str
    token: str
    external_id: str


_HOSTS = {
    "boards.greenhouse.io": "GREENHOUSE",
    "job-boards.greenhouse.io": "GREENHOUSE",
    "jobs.lever.co": "LEVER",
    "jobs.ashbyhq.com": "ASHBY",
}


def parse_job_url(raw: str) -> ParsedJobUrl:
    parts = urlsplit(raw.strip())
    source = _HOSTS.get((parts.hostname or "").lower())
    if parts.scheme.lower() not in ("http", "https") or source is None:
        raise ValueError("Unsupported job URL (use a Greenhouse, Lever or Ashby job link)")
    segments = [s for s in parts.path.split("/") if s]
    if source == "GREENHOUSE":
        if len(segments) < 3 or segments[1] != "jobs":
            raise ValueError("Unsupported Greenhouse job URL")
        return ParsedJobUrl(source, segments[0], segments[2])
    if len(segments) < 2:
        raise ValueError("Unsupported job URL")
    return ParsedJobUrl(source, segments[0], segments[1])
