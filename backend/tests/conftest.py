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



@pytest.fixture
def db(settings):
    engine = make_engine(settings.database_url)
    Base.metadata.create_all(engine)
    session = sessionmaker(bind=engine, expire_on_commit=False)()
    yield session
    session.close()
    engine.dispose()
