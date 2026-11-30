"""Leitura opcional de UMA página pública de vaga, sob demanda do usuário, sem IA.

Só lê dados estruturados (JSON-LD ``JobPosting``). LinkedIn e Indeed nunca são
acessados (login/anti-bot; não contornamos). Apenas http(s), hosts públicos,
com timeout e tamanho máximo. Qualquer falha vira um status, nunca uma exceção
para o chamador de ``read_page``.
"""
import ipaddress
import json
import re
import socket
import urllib.request
from typing import Callable, NamedTuple, Optional
from urllib.parse import urlsplit

from app.core.enums import JobSource
from app.modules.jobs.parsing import html_to_text, infer_work_model

TIMEOUT_SECONDS = 8
MAX_BYTES = 1_000_000
MAX_REDIRECTS = 3
USER_AGENT = "JobHunter/1.0 (leitura manual de uma vaga pelo usuario)"

NO_FETCH_SOURCES = {JobSource.LINKEDIN, JobSource.INDEED}
_LOCAL_SUFFIXES = (".local", ".localhost", ".internal", ".lan", ".home.arpa")


class PageUnavailable(Exception):
    """Página não pôde ser lida (rede, tamanho, tipo, redirecionamento inseguro)."""


class PageResult(NamedTuple):
    status: str  # ok | no_data | unavailable | blocked_source | blocked_host
    fields: Optional[dict]


# ---------- host público ----------

def _resolve(host: str) -> list:
    return [info[4][0] for info in socket.getaddrinfo(host, None)]


def _is_global(address: str) -> bool:
    ip = ipaddress.ip_address(address.split("%")[0])
    if isinstance(ip, ipaddress.IPv6Address) and ip.ipv4_mapped:
        ip = ip.ipv4_mapped
    return ip.is_global


def is_public_host(host: Optional[str], resolver: Optional[Callable[[str], list]] = None) -> bool:
    if not host:
        return False
    host = host.strip("[]").lower().rstrip(".")
    try:
        return _is_global(host)
    except ValueError:
        pass
    if host == "localhost" or "." not in host or host.endswith(_LOCAL_SUFFIXES):
        return False
    try:
        addresses = (resolver or _resolve)(host)
        return bool(addresses) and all(_is_global(a) for a in addresses)
    except (OSError, ValueError):
        return False


# ---------- download ----------

class _SafeRedirect(urllib.request.HTTPRedirectHandler):
    max_redirections = MAX_REDIRECTS

    def redirect_request(self, req, fp, code, msg, headers, newurl):
        parts = urlsplit(newurl)
        if parts.scheme not in ("http", "https") or not is_public_host(parts.hostname):
            raise PageUnavailable("redirecionamento para destino não permitido")
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def fetch_html(url: str, *, opener=None) -> str:
    opener = opener or urllib.request.build_opener(_SafeRedirect())
    request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT, "Accept": "text/html"})
    try:
        with opener.open(request, timeout=TIMEOUT_SECONDS) as resp:
            ctype = resp.headers.get("Content-Type", "") or ""
            if not ctype.lower().startswith(("text/html", "application/xhtml")):
                raise PageUnavailable("conteúdo não é HTML")
            raw = resp.read(MAX_BYTES + 1)
    except PageUnavailable:
        raise
    except Exception as exc:  # rede, timeout, HTTP 4xx/5xx, URL inválida
        raise PageUnavailable(str(exc)) from exc
    if len(raw) > MAX_BYTES:
        raise PageUnavailable("página grande demais")
    m = re.search(r"charset=([\w-]+)", ctype, re.IGNORECASE)
    try:
        return raw.decode(m.group(1) if m else "utf-8", errors="replace")
    except LookupError:
        return raw.decode("utf-8", errors="replace")


# ---------- extração JSON-LD ----------

_LD_JSON = re.compile(
    r"<script[^>]+type=[\"']application/ld\+json[\"'][^>]*>(.*?)</script>", re.IGNORECASE | re.DOTALL
)


def _iter_nodes(data):
    if isinstance(data, list):
        for item in data:
            yield from _iter_nodes(item)
    elif isinstance(data, dict):
        yield data
        yield from _iter_nodes(data.get("@graph"))


def _is_posting(node: dict) -> bool:
    kind = node.get("@type")
    kinds = kind if isinstance(kind, list) else [kind]
    return "JobPosting" in kinds


def _text(value, limit: int) -> Optional[str]:
    if isinstance(value, str) and value.strip():
        return value.strip()[:limit]
    return None


def _company(node: dict) -> Optional[str]:
    org = node.get("hiringOrganization")
    if isinstance(org, dict):
        org = org.get("name")
    return _text(org, 200)


def _location(node: dict) -> Optional[str]:
    place = node.get("jobLocation")
    if isinstance(place, list):
        place = place[0] if place else None
    if not isinstance(place, dict):
        return None
    address = place.get("address")
    if isinstance(address, str):
        return _text(address, 200)
    if isinstance(address, dict):
        parts = [_text(address.get(k), 100) for k in ("addressLocality", "addressRegion")]
        return ", ".join(p for p in parts if p)[:200] or None
    return None


def _amount(raw):
    """int, None (ausente) ou False (presente porém inválido)."""
    if raw is None or raw == "":
        return None
    if isinstance(raw, bool):
        return False
    try:
        value = int(float(raw))
    except (TypeError, ValueError):
        return False
    return value if value >= 0 else False


def _salary(node: dict):
    base = node.get("baseSalary")
    none = (None, None, None)
    if not isinstance(base, dict):
        return none
    value = base.get("value")
    value = value if isinstance(value, dict) else {"value": value}
    lo, hi, single = (_amount(value.get(k)) for k in ("minValue", "maxValue", "value"))
    if False in (lo, hi, single):
        return none
    if lo is None and hi is None:
        lo = hi = single
    if lo is None and hi is None or (lo is not None and hi is not None and lo > hi):
        return none
    currency = base.get("currency")
    currency = currency.upper() if isinstance(currency, str) and len(currency) == 3 else None
    return lo, hi, currency


def _map_posting(node: dict) -> dict:
    location = _location(node)
    lo, hi, currency = _salary(node)
    remote = str(node.get("jobLocationType", "")).upper() == "TELECOMMUTE"
    description = node.get("description")
    return {
        "title": _text(node.get("title"), 300),
        "company": _company(node),
        "location": location,
        "work_model": "REMOTE" if remote else infer_work_model(None, location),
        "salary_min": lo,
        "salary_max": hi,
        "salary_currency": currency,
        "description": html_to_text(description if isinstance(description, str) else None),
    }


def extract_job_posting(html: str) -> Optional[dict]:
    for block in _LD_JSON.findall(html or ""):
        try:
            data = json.loads(block)
        except ValueError:
            continue
        for node in _iter_nodes(data):
            if _is_posting(node):
                return _map_posting(node)
    return None


# ---------- orquestração ----------

def read_page(url: str, source: JobSource) -> PageResult:
    if source in NO_FETCH_SOURCES:
        return PageResult("blocked_source", None)
    if not is_public_host(urlsplit(url).hostname):
        return PageResult("blocked_host", None)
    try:
        html = fetch_html(url)
    except PageUnavailable:
        return PageResult("unavailable", None)
    fields = extract_job_posting(html)
    return PageResult("ok", fields) if fields else PageResult("no_data", None)
