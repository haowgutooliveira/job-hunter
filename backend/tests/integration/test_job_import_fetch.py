import json

import pytest

from app.modules.jobs import page_reader
from app.modules.jobs.page_reader import PageUnavailable

GUPY = "https://acme.gupy.io/jobs/1234567"
POSTING = {
    "@type": "JobPosting",
    "title": "Gerente de Produto",
    "description": "<p>Liderar o produto.</p>",
    "hiringOrganization": {"name": "Acme Tecnologia"},
    "jobLocation": {"address": {"addressLocality": "São Paulo", "addressRegion": "SP"}},
    "baseSalary": {"currency": "BRL", "value": {"minValue": 10000, "maxValue": 14000}},
}
PAGE = f'<script type="application/ld+json">{json.dumps(POSTING)}</script>'


@pytest.fixture(autouse=True)
def _dns(monkeypatch):
    monkeypatch.setattr(page_reader, "_resolve", lambda h: ["93.184.216.34"])


def _fetcher(monkeypatch, html=PAGE, error=None):
    calls = []

    def fake(url, **kw):
        calls.append(url)
        if error:
            raise error
        return html

    monkeypatch.setattr(page_reader, "fetch_html", fake)
    return calls


def test_sem_fetch_a_pagina_nunca_e_lida(client, monkeypatch):
    calls = _fetcher(monkeypatch)
    body = client.post("/api/jobs/parse", json={"url": GUPY}).json()
    assert calls == []
    assert body["page_status"] == "not_requested"
    assert body["title"] is None


def test_fetch_preenche_campos_pela_pagina_e_nao_grava_nada(client, monkeypatch):
    calls = _fetcher(monkeypatch)
    r = client.post("/api/jobs/parse", json={"url": GUPY, "fetch": True})
    assert r.status_code == 200
    body = r.json()
    assert calls == [GUPY]
    assert body["page_status"] == "ok"
    assert body["title"] == "Gerente de Produto"
    assert body["company"] == "Acme Tecnologia"
    assert body["location"] == "São Paulo, SP"
    assert (body["salary_min"], body["salary_max"], body["salary_currency"]) == (10000, 14000, "BRL")
    assert body["description"] == "Liderar o produto."
    assert body["source"] == "GUPY" and body["external_id"] == "1234567"
    assert not {"title", "company", "location", "salary"} & set(body["missing"])
    assert client.get("/api/jobs").json()["total"] == 0


def test_texto_colado_tem_prioridade_sobre_a_pagina(client, monkeypatch):
    _fetcher(monkeypatch)
    texto = "Analista de Dados\nEmpresa: Beta SA\n"
    body = client.post("/api/jobs/parse", json={"text": texto, "url": GUPY, "fetch": True}).json()
    assert body["title"] == "Analista de Dados"
    assert body["company"] == "Beta SA"
    assert body["location"] == "São Paulo, SP"  # só a página trazia
    assert body["page_status"] == "ok"


def test_linkedin_e_indeed_nao_sao_acessados_e_voltam_so_com_url_e_fonte(client, monkeypatch):
    calls = _fetcher(monkeypatch)
    for url, source in (
        ("https://www.linkedin.com/jobs/view/3812345678", "LINKEDIN"),
        ("https://br.indeed.com/viewjob?jk=abc123def456", "INDEED"),
    ):
        body = client.post("/api/jobs/parse", json={"url": url, "fetch": True}).json()
        assert body["page_status"] == "blocked_source"
        assert body["source"] == source and body["title"] is None
    assert calls == []


@pytest.mark.parametrize("url", ["http://localhost:8010/vaga", "http://192.168.0.5/vaga"])
def test_host_local_nao_e_acessado_e_nao_gera_erro(client, monkeypatch, url):
    calls = _fetcher(monkeypatch)
    r = client.post("/api/jobs/parse", json={"url": url, "fetch": True})
    assert r.status_code == 200
    assert r.json()["page_status"] == "blocked_host"
    assert calls == []


def test_falha_de_rede_vira_fallback_sem_500(client, monkeypatch):
    _fetcher(monkeypatch, error=PageUnavailable("timeout"))
    r = client.post("/api/jobs/parse", json={"url": GUPY, "fetch": True})
    assert r.status_code == 200
    body = r.json()
    assert body["page_status"] == "unavailable"
    assert body["url"] == GUPY and body["source"] == "GUPY"
    assert {"title", "company"} <= set(body["missing"])


def test_pagina_sem_dados_estruturados_cai_no_fallback(client, monkeypatch):
    _fetcher(monkeypatch, html="<html><body>vaga sem json-ld</body></html>")
    body = client.post("/api/jobs/parse", json={"url": GUPY, "fetch": True}).json()
    assert body["page_status"] == "no_data"
    assert body["title"] is None and "title" in body["missing"]


def test_fetch_sem_nenhuma_url_nao_acessa_a_rede(client, monkeypatch):
    calls = _fetcher(monkeypatch)
    body = client.post("/api/jobs/parse", json={"text": "Analista\nEmpresa: Beta", "fetch": True}).json()
    assert body["page_status"] == "no_url"
    assert calls == []


def test_duplicata_e_detectada_com_os_dados_lidos_da_pagina(client, monkeypatch):
    from tests.conftest import make_job

    job = make_job(client, title="Gerente de Produto", company="Acme Tecnologia", url="https://x.com/1").json()
    _fetcher(monkeypatch)
    dup = client.post("/api/jobs/parse", json={"url": GUPY, "fetch": True}).json()["duplicates"]
    assert [j["id"] for j in dup["similar"]] == [job["id"]]
