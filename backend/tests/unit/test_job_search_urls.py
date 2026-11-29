import pytest

from app.modules.job_search.urls import parse_job_url


@pytest.mark.parametrize(
    "url,expected",
    [
        ("https://boards.greenhouse.io/acme/jobs/4001", ("GREENHOUSE", "acme", "4001")),
        ("https://job-boards.greenhouse.io/acme/jobs/4001?gh_src=x", ("GREENHOUSE", "acme", "4001")),
        ("https://jobs.lever.co/globex/abc-123", ("LEVER", "globex", "abc-123")),
        ("https://jobs.lever.co/globex/abc-123/apply", ("LEVER", "globex", "abc-123")),
        ("https://jobs.ashbyhq.com/initech/uuid-1/application", ("ASHBY", "initech", "uuid-1")),
    ],
)
def test_parse_job_url_detecta_fonte_token_e_id(url, expected):
    p = parse_job_url(url)
    assert (p.source, p.token, p.external_id) == expected


@pytest.mark.parametrize("url", ["https://example.com/jobs/1", "https://jobs.lever.co/globex", "ftp://jobs.lever.co/a/b", "not a url"])
def test_parse_job_url_rejeita_dominio_ou_formato_nao_suportado(url):
    with pytest.raises(ValueError):
        parse_job_url(url)
