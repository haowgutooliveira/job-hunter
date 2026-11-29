import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import sessionmaker

from app.core.config import Settings, get_settings
from app.core.database import Base, get_db, make_engine
from app.main import app


@pytest.fixture
def settings(tmp_path):
    return Settings(
        database_url="sqlite:///" + str(tmp_path / "test.db"),
        documents_dir=str(tmp_path / "documents"),
        max_upload_mb=1,
        cors_origins=["http://localhost:5180"],
    )


@pytest.fixture
def client(settings):
    engine = make_engine(settings.database_url)
    Base.metadata.create_all(engine)
    session_factory = sessionmaker(bind=engine, expire_on_commit=False)

    def override_db():
        db = session_factory()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_db
    app.dependency_overrides[get_settings] = lambda: settings
    with TestClient(app, raise_server_exceptions=False) as c:
        yield c
    app.dependency_overrides.clear()
    engine.dispose()


def make_job(client, **overrides):
    payload = {
        "title": "Senior Product Manager",
        "company": "Acme",
        "url": "https://boards.greenhouse.io/acme/jobs/1",
    }
    payload.update(overrides)
    return client.post("/api/jobs", json=payload)


def make_application(client, **job_overrides):
    job = make_job(client, **job_overrides).json()
    return client.post("/api/applications", json={"job_id": job["id"]}).json()


class FakeWeb:
    """Rede falsa para os conectores: nenhum teste acessa a internet."""

    def __init__(self):
        import httpx

        self.routes = {}
        self.calls = []
        self.client = httpx.Client(transport=httpx.MockTransport(self._handler), timeout=10)

    def add(self, url, json=None, status=200, text=None, exc=None):
        self.routes[url] = {"json": json, "status": status, "text": text, "exc": exc}

    def _handler(self, request):
        import httpx

        url = str(request.url).split("?")[0]
        self.calls.append(url)
        route = self.routes.get(url)
        if route is None:
            return httpx.Response(404, json={"error": "not registered"})
        if route["exc"] is not None:
            raise route["exc"]
        if route["text"] is not None:
            return httpx.Response(route["status"], text=route["text"])
        return httpx.Response(route["status"], json=route["json"])


GH_URL = "https://boards-api.greenhouse.io/v1/boards/{token}/jobs"
LEVER_URL = "https://api.lever.co/v0/postings/{token}"
ASHBY_URL = "https://api.ashbyhq.com/posting-api/job-board/{token}"


@pytest.fixture
def fake_web():
    return FakeWeb()


@pytest.fixture
def web_client(client, fake_web):
    """Cliente da API com o cliente HTTP externo trocado pela rede falsa."""
    from app.modules.job_search.deps import get_http_client

    app.dependency_overrides[get_http_client] = lambda: fake_web.client
    yield client
    app.dependency_overrides.pop(get_http_client, None)


def make_company(client, **overrides):
    payload = {"name": "Acme", "source": "GREENHOUSE", "board_token": "acme"}
    payload.update(overrides)
    return client.post("/api/company-sources", json=payload)
