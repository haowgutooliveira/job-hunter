import httpx

from tests.conftest import ASHBY_URL, GH_URL, LEVER_URL, make_application, make_company
from tests.samples import ashby_job, gh_job, lever_posting


def _setup_tres_fontes(client, fake_web):
    make_company(client, name="Acme", source="GREENHOUSE", board_token="acme")
    make_company(client, name="Globex", source="LEVER", board_token="globex")
    make_company(client, name="Initech", source="ASHBY", board_token="initech")
    fake_web.add(GH_URL.format(token="acme"), json={"jobs": [gh_job(4001), gh_job(4002, title="Data Analyst", location="Lisboa")]})
    fake_web.add(LEVER_URL.format(token="globex"), json=[lever_posting()])
    fake_web.add(ASHBY_URL.format(token="initech"), json={"jobs": [ashby_job()]})


def _run(client, **body):
    return client.post("/api/job-search/run", json=body)


def _jobs(client):
    return client.get("/api/jobs", params={"limit": 100}).json()


# --- CF-01
def test_busca_grava_vagas_normalizadas_das_tres_fontes(web_client, fake_web):
    _setup_tres_fontes(web_client, fake_web)
    r = _run(web_client)
    assert r.status_code == 200
    body = r.json()
    assert body["totals"] == {"new": 4, "updated": 0, "ignored": 0, "errors": 0}
    assert [c["status"] for c in body["companies"]] == ["ok", "ok", "ok"]
    jobs = _jobs(web_client)
    assert jobs["total"] == 4
    by_source = {j["source"] for j in jobs["items"]}
    assert by_source == {"GREENHOUSE", "LEVER", "ASHBY"}
    gh = next(j for j in jobs["items"] if j["external_id"] == "4001")
    assert gh["company"] == "Acme" and gh["work_model"] == "REMOTE"


def test_busca_aplica_filtros_antes_de_gravar(web_client, fake_web):
    _setup_tres_fontes(web_client, fake_web)
    body = _run(web_client, keywords=["product manager"], location="brazil").json()
    assert body["totals"]["new"] == 1
    assert _jobs(web_client)["items"][0]["external_id"] == "4001"


def test_busca_so_consulta_empresas_selecionadas_e_ativas(web_client, fake_web):
    _setup_tres_fontes(web_client, fake_web)
    lever_id = next(c["id"] for c in web_client.get("/api/company-sources").json()["items"] if c["source"] == "LEVER")
    ashby_id = next(c["id"] for c in web_client.get("/api/company-sources").json()["items"] if c["source"] == "ASHBY")
    web_client.patch(f"/api/company-sources/{ashby_id}", json={"active": False})
    body = _run(web_client, company_source_ids=[lever_id, ashby_id]).json()
    assert [c["name"] for c in body["companies"]] == ["Globex"]
    assert fake_web.calls == [LEVER_URL.format(token="globex")]


# --- CF-02
def test_reexecutar_busca_nao_duplica_e_marca_ignoradas(web_client, fake_web):
    _setup_tres_fontes(web_client, fake_web)
    _run(web_client)
    body = _run(web_client).json()
    assert body["totals"] == {"new": 0, "updated": 0, "ignored": 4, "errors": 0}
    assert _jobs(web_client)["total"] == 4


def test_vaga_alterada_na_fonte_vira_atualizada(web_client, fake_web):
    _setup_tres_fontes(web_client, fake_web)
    _run(web_client)
    fake_web.add(GH_URL.format(token="acme"), json={"jobs": [gh_job(4001, title="Staff Product Manager"), gh_job(4002, title="Data Analyst", location="Lisboa")]})
    body = _run(web_client).json()
    assert body["totals"]["updated"] == 1
    titles = [j["title"] for j in _jobs(web_client)["items"] if j["external_id"] == "4001"]
    assert titles == ["Staff Product Manager"]


def test_vaga_que_sumiu_do_board_nao_e_apagada(web_client, fake_web):
    _setup_tres_fontes(web_client, fake_web)
    _run(web_client)
    fake_web.add(GH_URL.format(token="acme"), json={"jobs": []})
    _run(web_client)
    assert _jobs(web_client)["total"] == 4


def test_vaga_manual_com_mesma_url_e_atualizada_sem_duplicar(web_client, fake_web):
    make_company(web_client)
    web_client.post("/api/jobs", json={"title": "PM", "company": "Acme", "url": "https://boards.greenhouse.io/acme/jobs/4001"})
    fake_web.add(GH_URL.format(token="acme"), json={"jobs": [gh_job(4001)]})
    body = _run(web_client).json()
    assert body["totals"]["updated"] == 1 and body["totals"]["new"] == 0
    [job] = _jobs(web_client)["items"]
    assert job["source"] == "GREENHOUSE" and job["external_id"] == "4001"


def test_vaga_com_candidatura_e_preservada_na_atualizacao(web_client, fake_web):
    make_company(web_client)
    fake_web.add(GH_URL.format(token="acme"), json={"jobs": [gh_job(4001)]})
    _run(web_client)
    job_id = _jobs(web_client)["items"][0]["id"]
    web_client.post("/api/applications", json={"job_id": job_id})
    fake_web.add(GH_URL.format(token="acme"), json={"jobs": [gh_job(4001, title="Renamed")]})
    _run(web_client)
    assert web_client.get(f"/api/jobs/{job_id}").json()["title"] == "Renamed"
    assert web_client.get("/api/applications").json()["total"] == 1


# --- CF-03
def test_importar_url_cria_vaga_201_e_reimportar_atualiza_200(web_client, fake_web):
    fake_web.add(LEVER_URL.format(token="globex"), json=[lever_posting(), lever_posting(id="other", text="Other")])
    url = "https://jobs.lever.co/globex/abc-123"
    r = web_client.post("/api/job-search/import-url", json={"url": url})
    assert r.status_code == 201
    assert r.json()["title"] == "Growth Manager" and r.json()["source"] == "LEVER"
    fake_web.add(LEVER_URL.format(token="globex"), json=[lever_posting(text="Growth Lead")])
    r2 = web_client.post("/api/job-search/import-url", json={"url": url})
    assert r2.status_code == 200 and r2.json()["title"] == "Growth Lead"
    assert _jobs(web_client)["total"] == 1


def test_importar_url_usa_nome_da_empresa_cadastrada(web_client, fake_web):
    make_company(web_client, name="Acme Corp")
    fake_web.add(GH_URL.format(token="acme"), json={"jobs": [gh_job(4001)]})
    r = web_client.post("/api/job-search/import-url", json={"url": "https://boards.greenhouse.io/acme/jobs/4001"})
    assert r.json()["company"] == "Acme Corp"


def test_importar_url_de_dominio_nao_suportado_retorna_422(web_client):
    r = web_client.post("/api/job-search/import-url", json={"url": "https://example.com/jobs/1"})
    assert r.status_code == 422


def test_importar_url_de_vaga_inexistente_no_board_retorna_404(web_client, fake_web):
    fake_web.add(ASHBY_URL.format(token="initech"), json={"jobs": [ashby_job()]})
    r = web_client.post("/api/job-search/import-url", json={"url": "https://jobs.ashbyhq.com/initech/nao-existe"})
    assert r.status_code == 404


def test_importar_url_com_fonte_fora_do_ar_retorna_502(web_client, fake_web):
    fake_web.add(GH_URL.format(token="acme"), status=503, json={})
    r = web_client.post("/api/job-search/import-url", json={"url": "https://boards.greenhouse.io/acme/jobs/4001"})
    assert r.status_code == 502
    assert r.json()["code"] == "SOURCE_UNAVAILABLE"


# --- CI-01
def test_falha_parcial_continua_nas_demais_e_reporta_por_empresa(web_client, fake_web):
    _setup_tres_fontes(web_client, fake_web)
    fake_web.add(LEVER_URL.format(token="globex"), exc=httpx.ReadTimeout("slow"))
    fake_web.add(ASHBY_URL.format(token="initech"), status=429, json={})
    body = _run(web_client).json()
    by_name = {c["name"]: c for c in body["companies"]}
    assert by_name["Acme"]["status"] == "ok" and by_name["Acme"]["new"] == 2
    assert by_name["Globex"]["status"] == "error" and by_name["Globex"]["error"]
    assert by_name["Initech"]["status"] == "error"
    assert body["totals"]["errors"] == 2 and body["totals"]["new"] == 2
    assert _jobs(web_client)["total"] == 2


def test_board_inexistente_e_resposta_invalida_viram_erro_da_empresa_nao_500(web_client, fake_web):
    make_company(web_client, name="Acme", board_token="acme")
    make_company(web_client, name="Ghost", board_token="ghost")
    fake_web.add(GH_URL.format(token="acme"), text="<html>x</html>")
    body = _run(web_client).json()
    assert [c["status"] for c in body["companies"]] == ["error", "error"]


# --- CI-02
def test_segunda_busca_durante_a_primeira_retorna_409(web_client, fake_web):
    from app.modules.job_search import service

    make_company(web_client)
    assert service.SEARCH_LOCK.acquire(blocking=False)
    try:
        r = _run(web_client)
    finally:
        service.SEARCH_LOCK.release()
    assert r.status_code == 409 and r.json()["code"] == "SEARCH_IN_PROGRESS"


def test_lock_e_liberado_apos_sucesso_e_apos_excecao(web_client, fake_web, monkeypatch):
    from app.modules.job_search import service

    make_company(web_client)
    fake_web.add(GH_URL.format(token="acme"), json={"jobs": []})
    assert _run(web_client).status_code == 200
    assert _run(web_client).status_code == 200

    def boom(*a, **k):
        raise RuntimeError("falha inesperada")

    monkeypatch.setattr(service, "fetch_company", boom)
    assert _run(web_client).status_code in (200, 500)
    monkeypatch.undo()
    assert _run(web_client).status_code == 200


# --- CI-03
def test_ids_inexistentes_retornam_404_e_payload_invalido_422(web_client):
    assert _run(web_client, company_source_ids=[999]).status_code == 404
    assert _run(web_client, work_model="HOME").status_code == 422
    assert _run(web_client, keywords="product").status_code == 422


def test_sem_empresas_ativas_retorna_resposta_vazia_consistente(web_client, fake_web):
    body = _run(web_client).json()
    assert body["companies"] == []
    assert body["totals"] == {"new": 0, "updated": 0, "ignored": 0, "errors": 0}
    assert fake_web.calls == []
