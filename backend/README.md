# JobHunter Backend

FastAPI + SQLAlchemy (sync) + SQLite. Python 3.9+.

## Setup
```bash
cd backend
python3 -m venv .venv
.venv/bin/pip install -r requirements-dev.txt
```

Configuration comes from environment variables or the root `.env` (see `.env.example`).

## Database
```bash
.venv/bin/alembic upgrade head
```

## Run
```bash
.venv/bin/uvicorn app.main:app --host 127.0.0.1 --port 8010
```
Interactive docs at http://127.0.0.1:8010/docs.

## Test
```bash
.venv/bin/python -m pytest
```

## Modules (`app/modules`)
`jobs`, `company_sources`, `job_search` (Greenhouse/Lever/Ashby connectors, manual run + URL import), `applications` (with status history), `profile`, `documents` (local upload), `app_settings`.
Tests never hit the network: connectors take an injected `httpx.Client` (`httpx.MockTransport` in tests).
All endpoints live under `/api`; `/health` is public. Errors use `{"detail": ..., "code": ...}`.
The salary expectation in the profile is stored only in the local SQLite database.
