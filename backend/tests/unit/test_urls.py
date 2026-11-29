import pytest

from app.modules.jobs.urls import normalize_url


@pytest.mark.parametrize(
    "raw, expected",
    [
        ("https://Example.com/Jobs/1/", "https://example.com/Jobs/1"),
        ("https://example.com/jobs/1?utm_source=x&utm_medium=y", "https://example.com/jobs/1"),
        ("https://example.com/jobs/1#apply", "https://example.com/jobs/1"),
        ("https://example.com/jobs?gh_jid=42&fbclid=z", "https://example.com/jobs?gh_jid=42"),
    ],
)
def test_normalize_url_remove_rastreamento_fragmento_e_barra_final(raw, expected):
    assert normalize_url(raw) == expected


def test_normalize_url_rejeita_esquema_invalido():
    with pytest.raises(ValueError):
        normalize_url("ftp://example.com/x")


def test_normalize_url_rejeita_texto_sem_host():
    with pytest.raises(ValueError):
        normalize_url("nao-e-url")
