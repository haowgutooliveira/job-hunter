import os

from tests.conftest import make_application


def upload(client, name="cv.pdf", content=b"%PDF-1.4 conteudo", mime="application/pdf", **data):
    data.setdefault("kind", "RESUME")
    return client.post("/api/documents", files={"file": (name, content, mime)}, data=data)


def test_upload_grava_arquivo_com_nome_uuid_no_diretorio_configurado(client, settings):
    r = upload(client)
    assert r.status_code == 201
    body = r.json()
    assert body["original_name"] == "cv.pdf"
    assert body["kind"] == "RESUME"
    assert body["size_bytes"] == len(b"%PDF-1.4 conteudo")
    files = os.listdir(settings.documents_dir)
    assert len(files) == 1 and files[0].endswith(".pdf") and files[0] != "cv.pdf"


def test_download_devolve_os_mesmos_bytes(client):
    doc = upload(client).json()
    r = client.get(f"/api/documents/{doc['id']}/download")
    assert r.status_code == 200
    assert r.content == b"%PDF-1.4 conteudo"


def test_listar_e_obter_documentos(client):
    doc = upload(client).json()
    assert client.get(f"/api/documents/{doc['id']}").json()["id"] == doc["id"]
    r = client.get("/api/documents").json()
    assert r["total"] == 1


def test_upload_vinculado_a_application_e_reclassificar(client):
    a = make_application(client)
    doc = upload(client, application_id=str(a["id"])).json()
    assert doc["application_id"] == a["id"]
    r = client.patch(f"/api/documents/{doc['id']}", json={"kind": "COVER_LETTER", "application_id": None})
    assert r.status_code == 200
    assert r.json()["kind"] == "COVER_LETTER"
    assert r.json()["application_id"] is None


def test_extensao_nao_permitida_retorna_415(client, settings):
    r = upload(client, name="malware.exe", mime="application/octet-stream")
    assert r.status_code == 415
    assert r.json()["code"] == "UNSUPPORTED_MEDIA_TYPE"
    assert not os.path.exists(settings.documents_dir) or os.listdir(settings.documents_dir) == []


def test_arquivo_maior_que_limite_retorna_413_e_nao_grava(client, settings):
    r = upload(client, content=b"a" * (1024 * 1024 + 1), name="big.txt", mime="text/plain")
    assert r.status_code == 413
    assert r.json()["code"] == "PAYLOAD_TOO_LARGE"
    assert not os.path.exists(settings.documents_dir) or os.listdir(settings.documents_dir) == []


def test_nome_com_path_traversal_e_sanitizado(client, settings):
    r = upload(client, name="../../etc/passwd.txt", mime="text/plain")
    assert r.status_code == 201
    assert "/" not in r.json()["original_name"] and ".." not in r.json()["original_name"]
    assert all(os.sep not in f for f in os.listdir(settings.documents_dir))


def test_upload_com_application_inexistente_retorna_404_e_nao_grava(client, settings):
    r = upload(client, application_id="999")
    assert r.status_code == 404
    assert not os.path.exists(settings.documents_dir) or os.listdir(settings.documents_dir) == []


def test_arquivo_vazio_retorna_422(client):
    assert upload(client, content=b"").status_code == 422


def test_tipo_de_documento_invalido_retorna_422(client):
    assert upload(client, kind="FOTO").status_code == 422


def test_documento_inexistente_retorna_404(client):
    assert client.get("/api/documents/999").status_code == 404
    assert client.get("/api/documents/999/download").status_code == 404
    assert client.delete("/api/documents/999").status_code == 404


def test_excluir_remove_arquivo_e_registro(client, settings):
    doc = upload(client).json()
    assert client.delete(f"/api/documents/{doc['id']}").status_code == 204
    assert os.listdir(settings.documents_dir) == []
    assert client.get(f"/api/documents/{doc['id']}").status_code == 404


def test_excluir_com_arquivo_ausente_no_disco_nao_quebra(client, settings):
    doc = upload(client).json()
    for f in os.listdir(settings.documents_dir):
        os.remove(os.path.join(settings.documents_dir, f))
    assert client.delete(f"/api/documents/{doc['id']}").status_code == 204
