import re
from typing import NamedTuple, Optional
from urllib.parse import parse_qs, parse_qsl, urlencode, urlsplit, urlunsplit

from app.core.enums import JobSource

_TRACKING_PARAMS = {
    "gclid", "fbclid", "ref", "mc_cid", "mc_eid", "igshid",
    "trackingid", "origin", "refid", "trk", "trkinfo",
}


class UrlInfo(NamedTuple):
    url: str
    source: JobSource
    external_id: Optional[str]


def normalize_url(raw: str) -> str:
    parts = urlsplit(raw.strip())
    if parts.scheme.lower() not in ("http", "https") or not parts.hostname:
        raise ValueError("URL must be http(s) with a host")
    query = [
        (k, v)
        for k, v in parse_qsl(parts.query, keep_blank_values=True)
        if not k.lower().startswith("utm_") and k.lower() not in _TRACKING_PARAMS
    ]
    return urlunsplit(
        (parts.scheme.lower(), parts.netloc.lower(), parts.path.rstrip("/"), urlencode(query), "")
    )


def _host_is(host: str, domain: str) -> bool:
    return host == domain or host.endswith("." + domain)


def _linkedin(parts) -> UrlInfo:
    job_id = None
    m = re.search(r"/jobs/view/(?:[^/?#]*?-)?(\d+)/?$", parts.path)
    if m:
        job_id = m.group(1)
    else:
        ids = parse_qs(parts.query).get("currentJobId")
        if ids and ids[0].isdigit():
            job_id = ids[0]
    if job_id:
        return UrlInfo(f"https://www.linkedin.com/jobs/view/{job_id}", JobSource.LINKEDIN, job_id)
    return UrlInfo(normalize_url(urlunsplit(parts)), JobSource.LINKEDIN, None)


def detect_source(raw: str) -> UrlInfo:
    """Detecta fonte, ID e URL canônica a partir do link. Função pura, sem rede."""
    clean = normalize_url(raw)
    parts = urlsplit(clean)
    host = (parts.hostname or "").lower()

    if _host_is(host, "linkedin.com"):
        return _linkedin(urlsplit(raw.strip()))

    def with_id(source: JobSource, pattern: str) -> UrlInfo:
        m = re.search(pattern, parts.path)
        return UrlInfo(clean, source, m.group(1) if m else None)

    if _host_is(host, "gupy.io"):
        info = with_id(JobSource.GUPY, r"/jobs/(\d+)")
        return info._replace(url=urlunsplit((parts.scheme, parts.netloc, parts.path, "", "")))
    if _host_is(host, "indeed.com"):
        jk = parse_qs(parts.query).get("jk")
        if jk:
            url = urlunsplit((parts.scheme, parts.netloc, "/viewjob", urlencode({"jk": jk[0]}), ""))
            return UrlInfo(url, JobSource.INDEED, jk[0])
        return UrlInfo(clean, JobSource.INDEED, None)
    if "pandape" in host:
        info = with_id(JobSource.PANDAPE, r"/Detail/(\d+)")
        return info._replace(url=urlunsplit((parts.scheme, parts.netloc, parts.path, "", "")))
    if _host_is(host, "greenhouse.io"):
        return with_id(JobSource.GREENHOUSE, r"/jobs/(\d+)")
    if _host_is(host, "lever.co"):
        return with_id(JobSource.LEVER, r"^/[^/]+/([0-9a-fA-F-]{36})")
    if _host_is(host, "ashbyhq.com"):
        return with_id(JobSource.ASHBY, r"^/[^/]+/([0-9a-fA-F-]{36})")

    for domain, source in (
        ("catho.com.br", JobSource.CATHO),
        ("infojobs.com.br", JobSource.INFOJOBS),
        ("vagas.com.br", JobSource.VAGAS_COM),
        ("myworkdayjobs.com", JobSource.WORKDAY),
    ):
        if _host_is(host, domain):
            return UrlInfo(clean, source, None)
    return UrlInfo(clean, JobSource.OTHER, None)
