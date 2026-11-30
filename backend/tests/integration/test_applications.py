from concurrent.futures import ThreadPoolExecutor

from tests.conftest import make_application, make_job


def test_criar_application_nasce_discovered_com_historico_inicial(client):
    app_ = make_application(client)
    assert app_["status"] == "DISCOVERED"
    hist = client.get(f"/api/applications/{app_['id']}/history").json()
    assert len(hist) == 1
    assert hist[0]["from_status"] is None
    assert hist[0]["to_status"] == "DISCOVERED"


def test_obter_e_listar_applications_com_filtros(client):
    a1 = make_application(client, url="https://x.com/1")
    a2 = make_application(client, url="https://x.com/2")
    client.post(f"/api/applications/{a2['id']}/status", json={"status": "SHORTLISTED"})
    assert client.get(f"/api/applications/{a1['id']}").status_code == 200
    r = client.get("/api/applications", params={"status": "SHORTLISTED"}).json()
    assert r["total"] == 1 and r["items"][0]["id"] == a2["id"]
    r = client.get("/api/applications", params={"job_id": a1["job_id"]}).json()
    assert r["total"] == 1 and r["items"][0]["id"] == a1["id"]


def test_mudar_status_grava_historico_e_permite_voltar(client):
    a = make_application(client)
    url = f"/api/applications/{a['id']}/status"
    assert client.post(url, json={"status": "APPLIED", "note": "enviei"}).status_code == 200
    assert client.post(url, json={"status": "PREPARING"}).status_code == 200
    hist = client.get(f"/api/applications/{a['id']}/history").json()
    assert [(h["from_status"], h["to_status"]) for h in hist] == [
        (None, "DISCOVERED"),
        ("DISCOVERED", "APPLIED"),
        ("APPLIED", "PREPARING"),
    ]
    assert hist[1]["note"] == "enviei"


def test_entrar_em_applied_preenche_applied_at(client):
    a = make_application(client)
    assert a["applied_at"] is None
    r = client.post(f"/api/applications/{a['id']}/status", json={"status": "APPLIED"})
    assert r.json()["applied_at"] is not None


def test_editar_application_notes_e_follow_up(client):
    a = make_application(client)
    r = client.patch(
        f"/api/applications/{a['id']}",
        json={"notes": "ligar", "follow_up_date": "2026-12-10"},
    )
    assert r.status_code == 200
    assert r.json()["notes"] == "ligar"
    assert r.json()["follow_up_date"] == "2026-12-10"


def test_status_inexistente_retorna_422(client):
    a = make_application(client)
    r = client.post(f"/api/applications/{a['id']}/status", json={"status": "HIRED"})
    assert r.status_code == 422


def test_application_para_job_inexistente_retorna_404(client):
    assert client.post("/api/applications", json={"job_id": 999}).status_code == 404


def test_application_inexistente_retorna_404(client):
    assert client.get("/api/applications/999").status_code == 404
    assert client.get("/api/applications/999/history").status_code == 404
    assert client.post("/api/applications/999/status", json={"status": "OFFER"}).status_code == 404


def test_segunda_application_para_mesmo_job_retorna_409(client):
    a = make_application(client)
    r = client.post("/api/applications", json={"job_id": a["job_id"]})
    assert r.status_code == 409


def test_criacoes_concorrentes_geram_uma_application_e_um_409(client):
    job = make_job(client).json()

    def create(_):
        return client.post("/api/applications", json={"job_id": job["id"]}).status_code

    with ThreadPoolExecutor(max_workers=2) as pool:
        codes = sorted(pool.map(create, range(2)))
    assert codes == [201, 409]


def test_excluir_application_apaga_historico_e_desvincula_documentos(client):
    a = make_application(client)
    doc = client.post(
        "/api/documents",
        files={"file": ("cv.pdf", b"%PDF-1.4", "application/pdf")},
        data={"kind": "RESUME", "application_id": str(a["id"])},
    ).json()
    assert client.delete(f"/api/applications/{a['id']}").status_code == 204
    assert client.get(f"/api/applications/{a['id']}/history").status_code == 404
    got = client.get(f"/api/documents/{doc['id']}")
    assert got.status_code == 200
    assert got.json()["application_id"] is None
    assert client.get(f"/api/jobs/{a['job_id']}").status_code == 200


def test_status_com_external_ref_grava_e_aparece_no_historico(client):
    a = make_application(client)
    r = client.post(
        f"/api/applications/{a['id']}/status",
        json={"status": "IN_REVIEW", "external_ref": "gmail:thread-abc123"},
    )
    assert r.status_code == 200
    hist = client.get(f"/api/applications/{a['id']}/history").json()
    assert hist[-1]["to_status"] == "IN_REVIEW"
    assert hist[-1]["external_ref"] == "gmail:thread-abc123"


def test_status_sem_external_ref_continua_valido(client):
    a = make_application(client)
    assert client.post(f"/api/applications/{a['id']}/status", json={"status": "APPLIED"}).status_code == 200
    hist = client.get(f"/api/applications/{a['id']}/history").json()
    assert all(h["external_ref"] is None for h in hist)


def test_processed_refs_lista_refs_sem_duplicados_e_ignora_vazios(client):
    a1 = make_application(client, url="https://x.com/1")
    a2 = make_application(client, url="https://x.com/2")
    for app_, status, ref in [
        (a1, "APPLIED", "gmail:t1"),
        (a1, "IN_REVIEW", "gmail:t1"),
        (a2, "APPLIED", "gmail:t2"),
        (a2, "INTERVIEW", None),
    ]:
        body = {"status": status}
        if ref:
            body["external_ref"] = ref
        client.post(f"/api/applications/{app_['id']}/status", json=body)
    r = client.get("/api/applications/processed-refs")
    assert r.status_code == 200
    assert sorted(r.json()["refs"]) == ["gmail:t1", "gmail:t2"]


def test_processed_refs_sem_historico_retorna_lista_vazia(client):
    assert client.get("/api/applications/processed-refs").json() == {"refs": []}


def test_external_ref_acima_de_200_caracteres_retorna_422(client):
    a = make_application(client)
    r = client.post(
        f"/api/applications/{a['id']}/status",
        json={"status": "APPLIED", "external_ref": "x" * 201},
    )
    assert r.status_code == 422
