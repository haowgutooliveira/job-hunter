import httpx
import pytest

from app.modules.job_search.connectors import ashby, greenhouse, lever
from app.modules.job_search.connectors.base import ConnectorError
from tests.conftest import ASHBY_URL, GH_URL, LEVER_URL
from tests.samples import ashby_job, gh_job, lever_posting


# --- Greenhouse (BE-03)
def test_greenhouse_mapeia_vaga(fake_web):
    fake_web.add(GH_URL.format(token="acme"), json={"jobs": [gh_job()]})
    [j] = greenhouse.fetch_jobs("acme", fake_web.client)
    assert j.source == "GREENHOUSE"
    assert j.external_id == "4001"
    assert j.title == "Senior Product Manager"
    assert j.url == "https://boards.greenhouse.io/acme/jobs/4001"
    assert j.location == "Remote - Brazil"
    assert j.work_model == "REMOTE"
    assert j.description == "Lead growth for B2B SaaS"
    assert j.posted_at is not None


def test_greenhouse_lista_vazia(fake_web):
    fake_web.add(GH_URL.format(token="acme"), json={"jobs": []})
    assert greenhouse.fetch_jobs("acme", fake_web.client) == []


def test_greenhouse_404_vira_erro_board_nao_encontrado(fake_web):
    fake_web.add(GH_URL.format(token="acme"), status=404, json={})
    with pytest.raises(ConnectorError) as e:
        greenhouse.fetch_jobs("acme", fake_web.client)
    assert e.value.kind == "NOT_FOUND"


def test_greenhouse_json_invalido_vira_erro_tratado(fake_web):
    fake_web.add(GH_URL.format(token="acme"), text="<html>oops</html>")
    with pytest.raises(ConnectorError) as e:
        greenhouse.fetch_jobs("acme", fake_web.client)
    assert e.value.kind == "INVALID_RESPONSE"


# --- Lever (BE-04)
def test_lever_mapeia_vaga(fake_web):
    fake_web.add(LEVER_URL.format(token="globex"), json=[lever_posting()])
    [j] = lever.fetch_jobs("globex", fake_web.client)
    assert j.source == "LEVER"
    assert j.external_id == "abc-123"
    assert j.title == "Growth Manager"
    assert j.url == "https://jobs.lever.co/globex/abc-123"
    assert j.location == "São Paulo"
    assert j.work_model == "HYBRID"
    assert j.description == "Own the growth funnel."
    assert j.posted_at.year == 2024


def test_lever_lista_vazia(fake_web):
    fake_web.add(LEVER_URL.format(token="globex"), json=[])
    assert lever.fetch_jobs("globex", fake_web.client) == []


def test_lever_404(fake_web):
    fake_web.add(LEVER_URL.format(token="globex"), status=404, json={})
    with pytest.raises(ConnectorError) as e:
        lever.fetch_jobs("globex", fake_web.client)
    assert e.value.kind == "NOT_FOUND"


def test_lever_json_invalido(fake_web):
    fake_web.add(LEVER_URL.format(token="globex"), json={"unexpected": "object"})
    with pytest.raises(ConnectorError) as e:
        lever.fetch_jobs("globex", fake_web.client)
    assert e.value.kind == "INVALID_RESPONSE"


# --- Ashby (BE-05)
def test_ashby_mapeia_vaga_com_compensacao(fake_web):
    fake_web.add(ASHBY_URL.format(token="initech"), json={"jobs": [ashby_job()]})
    [j] = ashby.fetch_jobs("initech", fake_web.client)
    assert j.source == "ASHBY"
    assert j.external_id == "uuid-1"
    assert j.url == "https://jobs.ashbyhq.com/initech/uuid-1"
    assert j.work_model == "REMOTE"
    assert (j.salary_min, j.salary_max, j.salary_currency) == (100000, 150000, "USD")
    assert j.posted_at is not None


def test_ashby_sem_compensacao_deixa_salario_nulo(fake_web):
    fake_web.add(ASHBY_URL.format(token="initech"), json={"jobs": [ashby_job(comp=False, is_remote=False, location="Lisboa")]})
    [j] = ashby.fetch_jobs("initech", fake_web.client)
    assert j.salary_min is None and j.salary_currency is None
    assert j.work_model == "UNKNOWN"


def test_ashby_lista_vazia_e_404(fake_web):
    fake_web.add(ASHBY_URL.format(token="initech"), json={"jobs": []})
    assert ashby.fetch_jobs("initech", fake_web.client) == []
    fake_web.add(ASHBY_URL.format(token="nope"), status=404, json={})
    with pytest.raises(ConnectorError) as e:
        ashby.fetch_jobs("nope", fake_web.client)
    assert e.value.kind == "NOT_FOUND"


def test_ashby_json_invalido(fake_web):
    fake_web.add(ASHBY_URL.format(token="initech"), text="not json")
    with pytest.raises(ConnectorError) as e:
        ashby.fetch_jobs("initech", fake_web.client)
    assert e.value.kind == "INVALID_RESPONSE"


# --- erros comuns
@pytest.mark.parametrize("module,url", [(greenhouse, GH_URL), (lever, LEVER_URL), (ashby, ASHBY_URL)])
def test_rate_limit_e_timeout_viram_erros_tipados(fake_web, module, url):
    fake_web.add(url.format(token="t"), status=429, json={})
    with pytest.raises(ConnectorError) as e:
        module.fetch_jobs("t", fake_web.client)
    assert e.value.kind == "RATE_LIMITED"

    fake_web.add(url.format(token="t"), exc=httpx.ReadTimeout("slow"))
    with pytest.raises(ConnectorError) as e:
        module.fetch_jobs("t", fake_web.client)
    assert e.value.kind == "TIMEOUT"

    fake_web.add(url.format(token="t"), status=503, json={})
    with pytest.raises(ConnectorError) as e:
        module.fetch_jobs("t", fake_web.client)
    assert e.value.kind == "UNAVAILABLE"
