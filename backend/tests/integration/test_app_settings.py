def test_put_cria_atualiza_e_get_lista(client):
    assert client.get("/api/settings").json() == {"values": {}}
    assert client.put("/api/settings/theme", json={"value": "dark"}).status_code == 200
    assert client.put("/api/settings/theme", json={"value": "light"}).status_code == 200
    client.put("/api/settings/filters", json={"value": {"remote": True, "tags": [1, 2]}})
    values = client.get("/api/settings").json()["values"]
    assert values == {"theme": "light", "filters": {"remote": True, "tags": [1, 2]}}


def test_chave_invalida_retorna_422(client):
    assert client.put("/api/settings/BAD KEY!", json={"value": 1}).status_code == 422
    assert client.put("/api/settings/" + "a" * 65, json={"value": 1}).status_code == 422


def test_payload_grande_demais_retorna_422(client):
    r = client.put("/api/settings/big", json={"value": "x" * 20000})
    assert r.status_code == 422


def test_payload_sem_value_retorna_422(client):
    assert client.put("/api/settings/theme", json={}).status_code == 422
