VALID = {
    "full_name": "Fulano de Tal",
    "headline": "Product Marketing",
    "summary": "Resumo",
    "skills": ["SEO", "Analytics"],
    "years_experience": 8,
    "seniority": "SENIOR",
    "preferred_work_model": "REMOTE",
}


def test_get_profile_inexistente_retorna_404(client):
    assert client.get("/api/profile").status_code == 404


def test_put_profile_cria_e_depois_atualiza_o_mesmo_registro(client):
    r1 = client.put("/api/profile", json=VALID)
    assert r1.status_code == 200
    assert r1.json()["skills"] == ["SEO", "Analytics"]
    r2 = client.put("/api/profile", json={**VALID, "headline": "Novo"})
    assert r2.status_code == 200
    assert r2.json()["id"] == r1.json()["id"]
    assert client.get("/api/profile").json()["headline"] == "Novo"


def test_profile_guarda_pretensao_salarial_apenas_no_banco(client):
    r = client.put("/api/profile", json={**VALID, "salary_expectation": 1})
    assert r.status_code == 200
    assert client.get("/api/profile").json()["salary_expectation"] == 1


def test_profile_invalido_retorna_422(client):
    assert client.put("/api/profile", json={**VALID, "years_experience": -1}).status_code == 422
    assert client.put("/api/profile", json={**VALID, "preferred_work_model": "MARS"}).status_code == 422
    assert client.put("/api/profile", json={**VALID, "full_name": ""}).status_code == 422
