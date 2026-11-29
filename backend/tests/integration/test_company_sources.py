from tests.conftest import make_company


def test_criar_empresa_monitorada_retorna_201_ativa_por_padrao(client):
    r = make_company(client)
    assert r.status_code == 201
    body = r.json()
    assert body["id"] > 0
    assert body["active"] is True
    assert body["board_token"] == "acme"


def test_listar_empresas_monitoradas(client):
    make_company(client)
    make_company(client, name="Globex", source="LEVER", board_token="globex")
    body = client.get("/api/company-sources").json()
    assert [c["name"] for c in body["items"]] == ["Acme", "Globex"]
    assert body["total"] == 2


def test_editar_e_desativar_empresa(client):
    c = make_company(client).json()
    r = client.patch(f"/api/company-sources/{c['id']}", json={"active": False, "name": "Acme Inc"})
    assert r.status_code == 200
    assert r.json()["active"] is False
    assert r.json()["name"] == "Acme Inc"


def test_excluir_empresa_retorna_204(client):
    c = make_company(client).json()
    assert client.delete(f"/api/company-sources/{c['id']}").status_code == 204
    assert client.get("/api/company-sources").json()["total"] == 0


def test_empresa_com_fonte_invalida_retorna_422(client):
    assert make_company(client, source="MANUAL").status_code == 422
    assert make_company(client, source="INDEED").status_code == 422


def test_empresa_com_token_invalido_retorna_422(client):
    assert make_company(client, board_token="ac me/../x").status_code == 422
    assert make_company(client, board_token="").status_code == 422
    assert make_company(client, name="   ").status_code == 422


def test_empresa_duplicada_fonte_e_token_retorna_409(client):
    make_company(client)
    r = make_company(client, name="Outra")
    assert r.status_code == 409
    assert r.json()["code"] == "CONFLICT"


def test_empresa_inexistente_retorna_404(client):
    assert client.patch("/api/company-sources/999", json={"active": False}).status_code == 404
    assert client.delete("/api/company-sources/999").status_code == 404
