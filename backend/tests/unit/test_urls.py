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


from app.core.enums import JobSource
from app.modules.jobs.urls import detect_source


@pytest.mark.parametrize(
    "raw",
    [
        "https://www.linkedin.com/jobs/view/3812345678/?trackingId=abc&refId=xyz&origin=JOB_ALERT",
        "https://br.linkedin.com/jobs/view/gerente-de-produto-at-acme-3812345678?trackingId=abc",
        "https://www.linkedin.com/jobs/collections/recommended/?currentJobId=3812345678&origin=x",
        "https://www.linkedin.com/jobs/search/?currentJobId=3812345678&keywords=produto",
    ],
)
def test_detect_source_linkedin_gera_url_canonica_e_id(raw):
    info = detect_source(raw)
    assert info.source == JobSource.LINKEDIN
    assert info.external_id == "3812345678"
    assert info.url == "https://www.linkedin.com/jobs/view/3812345678"


def test_detect_source_gupy_extrai_id_e_limpa_rastreio():
    info = detect_source("https://acme.gupy.io/jobs/1234567?jobBoardSource=gupy_public_page&utm_source=x")
    assert info.source == JobSource.GUPY
    assert info.external_id == "1234567"
    assert info.url == "https://acme.gupy.io/jobs/1234567"


def test_detect_source_indeed_usa_parametro_jk():
    info = detect_source("https://br.indeed.com/viewjob?jk=a1b2c3d4e5&from=serp&vjs=3")
    assert info.source == JobSource.INDEED
    assert info.external_id == "a1b2c3d4e5"
    assert info.url == "https://br.indeed.com/viewjob?jk=a1b2c3d4e5"


def test_detect_source_pandape_extrai_id_do_detail():
    info = detect_source("https://acme.pandape.com.br/Vacancy/Detail/98765?origin=email")
    assert info.source == JobSource.PANDAPE
    assert info.external_id == "98765"
    assert info.url == "https://acme.pandape.com.br/Vacancy/Detail/98765"


@pytest.mark.parametrize(
    "raw, source, external_id",
    [
        ("https://boards.greenhouse.io/acme/jobs/555", JobSource.GREENHOUSE, "555"),
        ("https://jobs.lever.co/acme/0a1b2c3d-1111-2222-3333-444455556666", JobSource.LEVER, "0a1b2c3d-1111-2222-3333-444455556666"),
        ("https://jobs.ashbyhq.com/acme/0a1b2c3d-1111-2222-3333-444455556666", JobSource.ASHBY, "0a1b2c3d-1111-2222-3333-444455556666"),
    ],
)
def test_detect_source_boards_de_ats(raw, source, external_id):
    info = detect_source(raw)
    assert info.source == source
    assert info.external_id == external_id


@pytest.mark.parametrize(
    "raw, source",
    [
        ("https://www.catho.com.br/vagas/gerente-de-produto/123/", JobSource.CATHO),
        ("https://www.infojobs.com.br/vaga-de-analista__999.aspx", JobSource.INFOJOBS),
        ("https://www.vagas.com.br/vagas/v123/analista", JobSource.VAGAS_COM),
        ("https://acme.wd3.myworkdayjobs.com/pt-BR/careers/job/SP/Analista_R1", JobSource.WORKDAY),
    ],
)
def test_detect_source_host_conhecido_mapeia_so_a_fonte(raw, source):
    info = detect_source(raw)
    assert info.source == source
    assert info.external_id is None


def test_detect_source_host_desconhecido_vira_other():
    info = detect_source("https://carreiras.exemplo.com.br/vaga/10?utm_campaign=x")
    assert info.source == JobSource.OTHER
    assert info.external_id is None
    assert info.url == "https://carreiras.exemplo.com.br/vaga/10"


def test_detect_source_remove_parametros_de_rastreio_extras():
    info = detect_source("https://carreiras.exemplo.com.br/vaga?id=7&trackingId=a&origin=b&refId=c&gclid=d")
    assert info.url == "https://carreiras.exemplo.com.br/vaga?id=7"


@pytest.mark.parametrize("raw", ["ftp://linkedin.com/jobs/view/1", "nao-e-url", ""])
def test_detect_source_rejeita_entrada_invalida(raw):
    with pytest.raises(ValueError):
        detect_source(raw)
