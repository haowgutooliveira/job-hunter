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
.venv/bin/uvicorn app.main:app --host 127.0.0.1 --port 8000
```
Interactive docs at http://127.0.0.1:8000/docs.

## Test
```bash
.venv/bin/python -m pytest
```

## Modules (`app/modules`)
`jobs`, `applications` (with status history), `profile`, `documents` (local upload), `app_settings`.
All endpoints live under `/api`; `/health` is public. Errors use `{"detail": ..., "code": ...}`.
The salary expectation in the profile is stored only in the local SQLite database.
