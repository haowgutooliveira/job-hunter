import html
import re
import unicodedata
from typing import Optional


def fold(text: str) -> str:
    """Minúsculas e sem acentos, para comparações determinísticas."""
    decomposed = unicodedata.normalize("NFKD", text)
    return "".join(c for c in decomposed if not unicodedata.combining(c)).lower()


_BLOCK_END = re.compile(r"</(p|div|li|h[1-6]|ul|ol)>|<br\s*/?>", re.IGNORECASE)
_TAG = re.compile(r"<[^>]+>")


def html_to_text(raw: Optional[str]) -> Optional[str]:
    if not raw:
        return None
    text = html.unescape(raw)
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
