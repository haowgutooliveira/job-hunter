import io
import json
import socket
import urllib.request

import pytest

from app.core.enums import JobSource
from app.modules.jobs import page_reader
from app.modules.jobs.page_reader import PageUnavailable


def _html(data, extra=""):
    return (
        "<html><head><title>x</title>"
        f'<script type="application/ld+json">{json.dumps(data)}</script>{extra}'
        "</head><body></body></html>"
    )


POSTING = {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    "title": "Gerente de Produto",
    "description": "<p>Liderar o produto &amp; a equipe.</p><ul><li>Roadmap</li></ul>",
    "hiringOrganization": {"@type": "Organization", "name": "Acme Tecnologia"},
    "jobLocation": {
        "@type": "Place",
        "address": {"@type": "PostalAddress", "addressLocality": "São Paulo", "addressRegion": "SP"},
    },
    "baseSalary": {
        "@type": "MonetaryAmount",
        "currency": "BRL",
        "value": {"@type": "QuantitativeValue", "minValue": 10000, "maxValue": 14000, "unitText": "MONTH"},
    },
}


# ---------- extração de JSON-LD ----------

def test_extrai_campos_do_json_ld_jobposting():
    found = page_reader.extract_job_posting(_html(POSTING))
    assert found["title"] == "Gerente de Produto"
    assert found["company"] == "Acme Tecnologia"
    assert found["location"] == "São Paulo, SP"
    assert (found["salary_min"], found["salary_max"], found["salary_currency"]) == (10000, 14000, "BRL")
    assert found["description"] == "Liderar o produto & a equipe.\nRoadmap"
    assert found["work_model"] == "UNKNOWN"


def test_telecommute_vira_remoto():
    posting = dict(POSTING, jobLocationType="TELECOMMUTE")
    assert page_reader.extract_job_posting(_html(posting))["work_model"] == "REMOTE"


def test_encontra_jobposting_em_graph_e_em_lista():
    assert page_reader.extract_job_posting(_html({"@graph": [{"@type": "WebSite"}, POSTING]}))["title"] == "Gerente de Produto"
    assert page_reader.extract_job_posting(_html([{"@type": "Organization"}, POSTING]))["title"] == "Gerente de Produto"


def test_campos_ausentes_ficam_none_sem_falhar():
    found = page_reader.extract_job_posting(_html({"@type": "JobPosting", "title": "Analista"}))
    assert found["title"] == "Analista"
    assert found["company"] is None and found["location"] is None
    assert found["salary_min"] is None and found["salary_currency"] is None


def test_salario_unico_preenche_min_e_max():
    posting = dict(POSTING, baseSalary={"currency": "BRL", "value": {"value": 8000}})
    found = page_reader.extract_job_posting(_html(posting))
    assert (found["salary_min"], found["salary_max"]) == (8000, 8000)


def test_salario_invertido_ou_invalido_e_ignorado():
    posting = dict(POSTING, baseSalary={"currency": "BRL", "value": {"minValue": "abc", "maxValue": 5}})
    found = page_reader.extract_job_posting(_html(posting))
    assert found["salary_min"] is None and found["salary_max"] is None


@pytest.mark.parametrize(
    "html",
    [
        "<html><body>sem dados</body></html>",
        '<script type="application/ld+json">{quebrado</script>',
        '<script type="application/ld+json">{"@type": "Organization"}</script>',
        "",
    ],
)
def test_sem_jobposting_valido_devolve_none(html):
    assert page_reader.extract_job_posting(html) is None


# ---------- host público ----------

@pytest.mark.parametrize(
    "host",
    ["localhost", "127.0.0.1", "10.0.0.5", "192.168.1.10", "172.16.0.1", "169.254.169.254",
     "0.0.0.0", "::1", "meu.local", "api.internal", "intranet"],
)
def test_hosts_locais_e_privados_sao_rejeitados(host):
    assert page_reader.is_public_host(host, resolver=lambda h: ["93.184.216.34"]) is False


def test_ip_publico_e_aceito():
    assert page_reader.is_public_host("93.184.216.34") is True


def test_nome_que_resolve_para_ip_privado_e_rejeitado():
    assert page_reader.is_public_host("acme.gupy.io", resolver=lambda h: ["10.1.2.3"]) is False
    assert page_reader.is_public_host("acme.gupy.io", resolver=lambda h: ["93.184.216.34", "127.0.0.1"]) is False


def test_nome_publico_e_aceito_e_falha_de_dns_rejeita():
    assert page_reader.is_public_host("acme.gupy.io", resolver=lambda h: ["93.184.216.34"]) is True

    def falha(h):
        raise socket.gaierror("sem dns")

    assert page_reader.is_public_host("acme.gupy.io", resolver=falha) is False


# ---------- download com limites ----------

class _Resp:
    def __init__(self, body=b"<html></html>", ctype="text/html; charset=utf-8"):
        self._body = io.BytesIO(body)
        self.headers = {"Content-Type": ctype}

    def read(self, n=-1):
        return self._body.read(n)

    def __enter__(self):
        return self

    def __exit__(self, *a):
        return False


class _Opener:
    def __init__(self, resp=None, error=None):
        self.resp, self.error, self.calls = resp, error, []

    def open(self, req, timeout=None):
        self.calls.append((req.full_url, timeout, req.get_header("User-agent")))
        if self.error:
            raise self.error
        return self.resp


def test_fetch_html_devolve_texto_com_timeout_e_user_agent():
    opener = _Opener(_Resp("<p>ação</p>".encode("utf-8")))
    assert page_reader.fetch_html("https://acme.gupy.io/jobs/1", opener=opener) == "<p>ação</p>"
    url, timeout, ua = opener.calls[0]
    assert timeout == page_reader.TIMEOUT_SECONDS
    assert "JobHunter" in ua


def test_fetch_html_rejeita_conteudo_que_nao_e_html():
    with pytest.raises(PageUnavailable):
        page_reader.fetch_html("https://x.com/a.pdf", opener=_Opener(_Resp(b"%PDF", "application/pdf")))


def test_fetch_html_rejeita_pagina_maior_que_o_limite():
    big = b"a" * (page_reader.MAX_BYTES + 1)
    with pytest.raises(PageUnavailable):
        page_reader.fetch_html("https://x.com/a", opener=_Opener(_Resp(big)))


@pytest.mark.parametrize("error", [TimeoutError("t"), OSError("x"), ValueError("y")])
def test_fetch_html_converte_erros_de_rede_em_page_unavailable(error):
    with pytest.raises(PageUnavailable):
        page_reader.fetch_html("https://x.com/a", opener=_Opener(error=error))


def test_redirecionamento_para_host_privado_e_bloqueado(monkeypatch):
    monkeypatch.setattr(page_reader, "_resolve", lambda h: ["93.184.216.34"])
    handler = page_reader._SafeRedirect()
    req = urllib.request.Request("https://acme.gupy.io/jobs/1")
    with pytest.raises(PageUnavailable):
        handler.redirect_request(req, None, 302, "Found", {}, "http://127.0.0.1:8010/admin")
    with pytest.raises(PageUnavailable):
        handler.redirect_request(req, None, 302, "Found", {}, "file:///etc/passwd")
    ok = handler.redirect_request(req, None, 302, "Found", {}, "https://acme.gupy.io/jobs/2")
    assert ok is not None


# ---------- read_page ----------

def _boom(url, **kw):
    raise AssertionError("não deveria acessar a rede")


@pytest.fixture(autouse=True)
def _dns(monkeypatch):
    monkeypatch.setattr(page_reader, "_resolve", lambda h: ["93.184.216.34"])


@pytest.mark.parametrize("source", [JobSource.LINKEDIN, JobSource.INDEED])
def test_linkedin_e_indeed_nunca_sao_acessados(monkeypatch, source):
    monkeypatch.setattr(page_reader, "fetch_html", _boom)
    result = page_reader.read_page("https://www.linkedin.com/jobs/view/1", source)
    assert (result.status, result.fields) == ("blocked_source", None)


@pytest.mark.parametrize("url", ["http://localhost:8010/x", "http://127.0.0.1/x", "https://10.0.0.1/vaga"])
def test_host_local_ou_privado_nao_e_acessado(monkeypatch, url):
    monkeypatch.setattr(page_reader, "fetch_html", _boom)
    assert page_reader.read_page(url, JobSource.OTHER).status == "blocked_host"


def test_read_page_ok_no_data_e_unavailable(monkeypatch):
    monkeypatch.setattr(page_reader, "fetch_html", lambda url, **kw: _html(POSTING))
    ok = page_reader.read_page("https://acme.gupy.io/jobs/1", JobSource.GUPY)
    assert ok.status == "ok" and ok.fields["title"] == "Gerente de Produto"

    monkeypatch.setattr(page_reader, "fetch_html", lambda url, **kw: "<html>nada</html>")
    assert page_reader.read_page("https://acme.gupy.io/jobs/1", JobSource.GUPY).status == "no_data"

    def falha(url, **kw):
        raise PageUnavailable("timeout")

    monkeypatch.setattr(page_reader, "fetch_html", falha)
    assert page_reader.read_page("https://acme.gupy.io/jobs/1", JobSource.GUPY).status == "unavailable"
