import os

from alembic import command
from alembic.config import Config
from sqlalchemy import create_engine, inspect

from app.main import app


def test_health_retorna_ok(client):
    r = client.get("/health")
    assert r.status_code == 200
    assert r.json() == {"status": "ok"}


def test_cors_permite_origem_configurada(client):
    r = client.options(
        "/api/jobs",
        headers={"Origin": "http://localhost:5180", "Access-Control-Request-Method": "GET"},
    )
    assert r.headers.get("access-control-allow-origin") == "http://localhost:5180"


def test_cors_nao_permite_outra_origem(client):
    r = client.options(
        "/api/jobs",
        headers={"Origin": "http://evil.example", "Access-Control-Request-Method": "GET"},
    )
    assert "access-control-allow-origin" not in r.headers


def test_alembic_upgrade_head_cria_todas_as_tabelas(tmp_path, monkeypatch):
    db_file = tmp_path / "mig.db"
    monkeypatch.setenv("DATABASE_URL", "sqlite:///" + str(db_file))
    backend_dir = os.path.dirname(os.path.dirname(os.path.dirname(__file__)))
    cfg = Config(os.path.join(backend_dir, "alembic.ini"))
    cfg.set_main_option("script_location", os.path.join(backend_dir, "alembic"))
    command.upgrade(cfg, "head")
    tables = set(inspect(create_engine("sqlite:///" + str(db_file))).get_table_names())
    assert {"jobs", "applications", "status_history", "profile", "documents", "app_settings"} <= tables


def test_erro_404_segue_formato_padrao(client):
    r = client.get("/api/jobs/999")
    assert r.status_code == 404
    assert r.json()["code"] == "NOT_FOUND"
    assert "detail" in r.json()


def test_erro_422_segue_formato_padrao(client):
    r = client.post("/api/jobs", json={})
    assert r.status_code == 422
    assert r.json()["code"] == "VALIDATION_ERROR"
    assert "detail" in r.json()


def test_erro_409_segue_formato_padrao(client):
    payload = {"title": "A", "company": "B", "url": "https://x.com/1"}
    client.post("/api/jobs", json=payload)
    r = client.post("/api/jobs", json=payload)
    assert r.status_code == 409
    assert r.json()["code"] == "CONFLICT"


def test_excecao_inesperada_retorna_500_sem_stack_trace(client):
    def boom():
        raise RuntimeError("segredo-interno")

    app.add_api_route("/__boom", boom, methods=["GET"])
    try:
        r = client.get("/__boom")
    finally:
        app.router.routes.pop()
    assert r.status_code == 500
    assert r.json()["code"] == "INTERNAL_ERROR"
    assert "segredo-interno" not in r.text
    assert "Traceback" not in r.text


def test_busca_por_conectores_da_fase_4_foi_removida(client):
    assert client.get("/api/company-sources").status_code == 404
    assert client.post("/api/job-search/run", json={}).status_code == 404
    assert client.post("/api/job-search/import-url", json={"url": "https://x.com"}).status_code == 404


def _alembic_cfg(db_file, monkeypatch):
    monkeypatch.setenv("DATABASE_URL", "sqlite:///" + str(db_file))
    backend_dir = os.path.dirname(os.path.dirname(os.path.dirname(__file__)))
    cfg = Config(os.path.join(backend_dir, "alembic.ini"))
    cfg.set_main_option("script_location", os.path.join(backend_dir, "alembic"))
    return cfg


def test_migration_0003_remove_company_sources_e_downgrade_recria(tmp_path, monkeypatch):
    db_file = tmp_path / "mig3.db"
    cfg = _alembic_cfg(db_file, monkeypatch)
    command.upgrade(cfg, "head")
    tables = set(inspect(create_engine("sqlite:///" + str(db_file))).get_table_names())
    assert "company_sources" not in tables
    command.downgrade(cfg, "0002")
    tables = set(inspect(create_engine("sqlite:///" + str(db_file))).get_table_names())
    assert "company_sources" in tables
