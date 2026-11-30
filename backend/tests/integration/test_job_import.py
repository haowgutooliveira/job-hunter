import socket

from tests.conftest import make_job

TEXTO = """Gerente de Produto
Acme Tecnologia · São Paulo, SP (Híbrido)
Salário: R$ 10.000 a R$ 14.000
https://www.linkedin.com/jobs/view/3812345678/?trackingId=abc
"""


def test_parse_por_texto_extrai_campos_e_detecta_fonte_pela_url_do_texto(client):
    r = client.post("/api/jobs/parse", json={"text": TEXTO})
    assert r.status_code == 200
    body = r.json()
    assert body["title"] == "Gerente de Produto"
    assert body["company"] == "Acme Tecnologia"
    assert body["work_model"] == "HYBRID"
    assert (body["salary_min"], body["salary_max"], body["salary_currency"]) == (10000, 14000, "BRL")
    assert body["source"] == "LINKEDIN"
    assert body["external_id"] == "3812345678"
    assert body["url"] == "https://www.linkedin.com/jobs/view/3812345678"
    assert body["missing"] == []
    assert body["duplicates"] == {"exact": None, "similar": []}


def test_parse_por_url_devolve_so_fonte_e_url_e_marca_o_resto_como_faltante(client):
    r = client.post("/api/jobs/parse", json={"url": "https://acme.gupy.io/jobs/1234567?utm_source=x"})
    assert r.status_code == 200
    body = r.json()
    assert body["source"] == "GUPY"
    assert body["external_id"] == "1234567"
    assert body["url"] == "https://acme.gupy.io/jobs/1234567"
    assert body["title"] is None and body["company"] is None
    assert {"title", "company"} <= set(body["missing"])
    assert "url" not in body["missing"]


def test_parse_por_texto_e_url_prioriza_a_url_informada(client):
    r = client.post(
        "/api/jobs/parse",
        json={"text": TEXTO, "url": "https://acme.gupy.io/jobs/99"},
    )
    body = r.json()
    assert body["source"] == "GUPY"
    assert body["url"] == "https://acme.gupy.io/jobs/99"
    assert body["title"] == "Gerente de Produto"
    assert "url" not in body["missing"]


def test_parse_retorna_duplicata_exata_e_similares(client):
    existente = make_job(
        client, url="https://www.linkedin.com/jobs/view/3812345678", title="Gerente de Produto", company="Acme Tecnologia"
    ).json()
    outra = make_job(
        client, url="https://x.com/outra", title="gerente de produto", company="ACME tecnologia"
    ).json()
    body = client.post("/api/jobs/parse", json={"text": TEXTO}).json()
    assert body["duplicates"]["exact"]["id"] == existente["id"]
    assert [j["id"] for j in body["duplicates"]["similar"]] == [outra["id"]]


def test_parse_nao_grava_nada_e_nao_acessa_a_rede(client, monkeypatch):
    def _bloqueado(*a, **k):
        raise AssertionError("acesso à rede não permitido")

    monkeypatch.setattr(socket.socket, "connect", _bloqueado)
    monkeypatch.setattr(socket, "create_connection", _bloqueado)
    assert client.post("/api/jobs/parse", json={"text": TEXTO}).status_code == 200
    assert client.get("/api/jobs").json()["total"] == 0


def test_check_duplicates_por_url_e_por_cargo_e_empresa(client):
    job = make_job(client, url="https://x.com/1", title="Analista", company="Acme").json()
    r = client.post("/api/jobs/check-duplicates", json={"url": "https://x.com/1?utm_source=a"})
    assert r.status_code == 200
    assert r.json()["exact"]["id"] == job["id"]
    r = client.post("/api/jobs/check-duplicates", json={"title": "ANALISTA", "company": "acme"})
    assert r.json()["exact"] is None
    assert [j["id"] for j in r.json()["similar"]] == [job["id"]]


def test_check_duplicates_sem_correspondencia_retorna_vazio(client):
    r = client.post("/api/jobs/check-duplicates", json={"title": "X", "company": "Y"})
    assert r.json() == {"exact": None, "similar": []}


# --- CI-01: entradas inválidas ---


def test_parse_sem_texto_nem_url_retorna_422(client):
    assert client.post("/api/jobs/parse", json={}).status_code == 422
    assert client.post("/api/jobs/parse", json={"text": "   "}).status_code == 422


def test_parse_com_texto_acima_de_50_mil_caracteres_retorna_422(client):
    assert client.post("/api/jobs/parse", json={"text": "a" * 50_001}).status_code == 422


def test_parse_com_url_invalida_retorna_422(client):
    assert client.post("/api/jobs/parse", json={"url": "nao-e-url"}).status_code == 422
    assert client.post("/api/jobs/parse", json={"url": "ftp://x.com/1"}).status_code == 422


def test_check_duplicates_sem_nenhum_campo_retorna_422(client):
    assert client.post("/api/jobs/check-duplicates", json={}).status_code == 422


def test_check_duplicates_com_url_invalida_retorna_422(client):
    assert client.post("/api/jobs/check-duplicates", json={"url": "nao-e-url"}).status_code == 422
