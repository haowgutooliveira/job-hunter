from tests.conftest import make_application, make_job


def test_criar_job_retorna_201_com_url_normalizada(client):
    r = make_job(client, url="https://Boards.Greenhouse.io/acme/jobs/1/?utm_source=x")
    assert r.status_code == 201
    body = r.json()
    assert body["id"] > 0
    assert body["url"] == "https://boards.greenhouse.io/acme/jobs/1"
    assert body["source"] == "MANUAL"
    assert body["work_model"] == "UNKNOWN"


def test_obter_job_por_id(client):
    job = make_job(client).json()
    r = client.get(f"/api/jobs/{job['id']}")
    assert r.status_code == 200
    assert r.json()["title"] == "Senior Product Manager"


def test_listar_jobs_pagina_e_informa_total(client):
    for i in range(5):
        make_job(client, url=f"https://x.com/{i}", title=f"Job {i}")
    r = client.get("/api/jobs", params={"limit": 2, "offset": 2})
    body = r.json()
    assert body["total"] == 5
    assert len(body["items"]) == 2


def test_listar_jobs_filtra_por_source_company_e_busca(client):
    make_job(client, url="https://a.com/1", company="Acme", source="LEVER", title="Growth Manager")
    make_job(client, url="https://a.com/2", company="Globex", source="ASHBY", title="Data Analyst")
    assert client.get("/api/jobs", params={"source": "LEVER"}).json()["total"] == 1
    assert client.get("/api/jobs", params={"company": "Globex"}).json()["total"] == 1
    r = client.get("/api/jobs", params={"q": "growth"})
    assert [j["title"] for j in r.json()["items"]] == ["Growth Manager"]


def test_listar_jobs_limite_maximo_100(client):
    assert client.get("/api/jobs", params={"limit": 101}).status_code == 422


def test_editar_job_parcialmente_atualiza_updated_at(client):
    job = make_job(client).json()
    r = client.patch(f"/api/jobs/{job['id']}", json={"location": "Remoto"})
    assert r.status_code == 200
    assert r.json()["location"] == "Remoto"
    assert r.json()["title"] == job["title"]
    assert r.json()["updated_at"] >= job["updated_at"]


def test_excluir_job_sem_application_retorna_204(client):
    job = make_job(client).json()
    assert client.delete(f"/api/jobs/{job['id']}").status_code == 204
    assert client.get(f"/api/jobs/{job['id']}").status_code == 404


def test_job_com_campos_invalidos_retorna_422(client):
    assert make_job(client, title="").status_code == 422
    assert make_job(client, company="  ").status_code == 422
    assert make_job(client, url="nao-e-url").status_code == 422
    assert make_job(client, source="FACEBOOK").status_code == 422
    assert make_job(client, work_model="MARS").status_code == 422


def test_job_inexistente_retorna_404(client):
    assert client.get("/api/jobs/999").status_code == 404
    assert client.patch("/api/jobs/999", json={"title": "x"}).status_code == 404
    assert client.delete("/api/jobs/999").status_code == 404


def test_job_com_mesma_url_normalizada_retorna_409(client):
    make_job(client, url="https://x.com/jobs/1")
    r = make_job(client, url="https://X.com/jobs/1/?utm_campaign=z")
    assert r.status_code == 409


def test_job_com_mesmo_source_e_external_id_retorna_409(client):
    make_job(client, url="https://x.com/1", source="LEVER", external_id="abc")
    r = make_job(client, url="https://x.com/2", source="LEVER", external_id="abc")
    assert r.status_code == 409


def test_jobs_sem_external_id_nao_conflitam_entre_si(client):
    assert make_job(client, url="https://x.com/1").status_code == 201
    assert make_job(client, url="https://x.com/2").status_code == 201


def test_excluir_job_com_application_retorna_409_e_preserva_job(client):
    app_ = make_application(client)
    r = client.delete(f"/api/jobs/{app_['job_id']}")
    assert r.status_code == 409
    assert client.get(f"/api/jobs/{app_['job_id']}").status_code == 200


import pytest

NOVAS_FONTES = ["LINKEDIN", "GUPY", "INDEED", "CATHO", "INFOJOBS", "VAGAS_COM", "PANDAPE", "WORKDAY"]


@pytest.mark.parametrize("fonte", NOVAS_FONTES)
def test_criar_vaga_com_fonte_do_brasil_retorna_201(client, fonte):
    r = make_job(client, url=f"https://x.com/{fonte}", source=fonte)
    assert r.status_code == 201
    assert r.json()["source"] == fonte


def test_listar_vagas_filtra_por_fonte_gupy(client):
    make_job(client, url="https://x.com/1", source="GUPY", title="Vaga Gupy")
    make_job(client, url="https://x.com/2", source="LINKEDIN", title="Vaga LinkedIn")
    r = client.get("/api/jobs", params={"source": "GUPY"})
    assert [j["title"] for j in r.json()["items"]] == ["Vaga Gupy"]


def test_fonte_invalida_retorna_422_ao_criar_e_filtrar(client):
    assert make_job(client, source="MONSTER").status_code == 422
    assert client.get("/api/jobs", params={"source": "MONSTER"}).status_code == 422


def test_vagas_antigas_com_fontes_originais_continuam_validas(client):
    for i, fonte in enumerate(["GREENHOUSE", "LEVER", "ASHBY", "MANUAL", "OTHER"]):
        assert make_job(client, url=f"https://x.com/old{i}", source=fonte).status_code == 201
    assert client.get("/api/jobs").json()["total"] == 5
