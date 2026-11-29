# Spec: Fase 2 — Backend e Banco de Dados
Data: 2026-11-29

## Contexto
Segundo o CLAUDE.md, a Fase 2 cria FastAPI, SQLite, models, validações, endpoints e testes.
Hoje `backend/` só contém `.gitkeep`. Esta fase é **somente backend** (sem UI, sem integração
com o frontend — isso é a Fase 3). Fora de escopo: Gmail, scoring, notificações, busca em
Greenhouse/Lever/Ashby, IA.

## Fluxo do usuário
Sem UI nesta fase. O consumo é via REST (futuro frontend, Fase 3):
1. Cadastra/edita o Professional Profile.
2. Cria Jobs (manualmente; importação automática é Fase 4).
3. Cria uma Application para um Job (1 por Job) e muda o status ao longo do funil; cada mudança gera histórico.
4. Sobe documentos/currículos (upload local) e os vincula (opcional) a uma Application.
5. Lê/edita Settings.

## Decisões de design
- **Escopo:** núcleo — Jobs, Applications (+ histórico de status), Profile, Documents, Settings.
- **Python 3.9** (único instalado): `venv` em `backend/.venv`, tipagem com `Optional[...]`, sem sintaxe 3.10+.
- **Stack:** FastAPI, Pydantic v2, SQLAlchemy 2.x **síncrono**, SQLite, Alembic (migração inicial versionada), pytest + httpx/TestClient.
- **Arquitetura:** monólito modular em `backend/app/` com módulos independentes: `jobs`, `applications`, `profile`, `documents`, `settings`; cada um com `models.py`, `schemas.py`, `router.py`, `service.py`. Núcleo em `app/core` (config, database, errors).
- **Config:** lida de variáveis de ambiente / `.env` raiz (`DATABASE_URL`, `BACKEND_HOST`, `BACKEND_PORT`, novo `CORS_ORIGINS` default `http://localhost:5173`, novo `MAX_UPLOAD_MB=10`). Adicionar `CORS_ORIGINS` ao `.env.example`.
- **Segurança:** sem auth (bind 127.0.0.1), CORS restrito, `/health`, erros JSON padronizados `{"detail": ..., "code": ...}`. Nenhuma credencial exposta.
- **Job:** campos título, empresa, URL, source (enum: GREENHOUSE, LEVER, ASHBY, MANUAL, OTHER), external_id (opcional), localização, work_model (REMOTE/HYBRID/ONSITE/UNKNOWN), descrição, faixa salarial opcional (publicada na vaga), posted_at, timestamps. Dedup: unique (source, external_id) quando external_id existe **e** URL normalizada (minúscula, sem query de tracking/fragmento/barra final) única → duplicata = 409.
- **Application:** 1 por Job (unique `job_id`, 409 em duplicata, inclusive sob concorrência via constraint). Status = os 11 do CLAUDE.md, default DISCOVERED. Transição **livre** (qualquer status válido), mas toda mudança grava `StatusHistory` (from, to, note, changed_at). Campos: notes, applied_at, próximo follow-up (data, informativo).
- **Exclusão:** deletar Job com Application → 409. Deletar Application apaga histórico e **desvincula** documentos (não os apaga).
- **Profile:** registro único (singleton, upsert via PUT): nome, headline, resumo, skills, anos de experiência, senioridade, work_model preferido, **salary_expectation (somente no banco)**.
- **Salário:** a pretensão salarial nunca aparece em código, seeds, testes, fixtures, docs ou specs versionados. Testes usam valores sintéticos genéricos (ex.: 1) apenas para verificar tipo/validação; `data/` já fora do git (verificar `.gitignore`).
- **Documents:** upload multipart; tipos pdf/docx/md/txt (valida extensão + content-type); máx. 10MB (413); grava em `data/documents/<uuid>.<ext>` (diretório configurável); metadados no SQLite (nome original, kind: RESUME/COVER_LETTER/OTHER, tamanho, mime, application_id opcional); endpoints de listar, baixar e deletar (remove arquivo + registro). Nome original sanitizado (sem path traversal).
- **Listagens:** `limit` (default 20, máx 100), `offset`, ordenação por `created_at desc`; filtros — Jobs: `source`, `company`, `q` (título/empresa/descrição); Applications: `status`, `job_id`. Resposta `{items, total}`.
- **Settings:** chave/valor JSON simples (GET lista, PUT por chave) — sem segredos.

## Endpoints (prefixo `/api`)
- `GET /health` (sem prefixo)
- `POST/GET /api/jobs`, `GET/PATCH/DELETE /api/jobs/{id}`
- `POST/GET /api/applications`, `GET/PATCH/DELETE /api/applications/{id}`, `POST /api/applications/{id}/status`, `GET /api/applications/{id}/history`
- `GET/PUT /api/profile`
- `POST/GET /api/documents`, `GET /api/documents/{id}`, `GET /api/documents/{id}/download`, `PATCH /api/documents/{id}`, `DELETE /api/documents/{id}`
- `GET /api/settings`, `PUT /api/settings/{key}`

## Estrutura de testes (bootstrap — não existe nada ainda)
`backend/pytest.ini`, `backend/tests/conftest.py` (engine SQLite em memória com `StaticPool`, override de `get_db`, `tmp_path` para documentos), `tests/unit/` (normalização de URL, validação de enums/schemas) e `tests/integration/` (endpoints). Cobertura via `pytest-cov`.

## Tarefas (fatiadas em TDD)
- [x] [INF-01] Bootstrap: venv 3.9, `requirements.txt`/`requirements-dev.txt`, `app/main.py`, config, database, pytest.ini, conftest — Testes: `GET /health` retorna 200 `{"status":"ok"}`; CORS permite origem configurada e não a outra
- [x] [INF-02] Alembic com migração inicial + `.gitignore`/`.env.example` atualizados — Testes: `alembic upgrade head` em SQLite temporário cria todas as tabelas
- [x] [CF-01] Jobs: criar e obter — Testes: POST válido retorna 201 com id e URL normalizada; GET por id retorna o job
- [x] [CF-02] Jobs: listar com paginação e filtros — Testes: `limit/offset/total` corretos; filtros `source`, `company`, `q`
- [x] [CF-03] Jobs: editar e excluir — Testes: PATCH parcial atualiza `updated_at`; DELETE sem application retorna 204
- [x] [CI-01] Jobs inválidos — Testes: título/empresa vazios, URL inválida, enum inválido → 422; id inexistente → 404
- [x] [CI-02] Jobs duplicados — Testes: mesma URL normalizada (com `?utm_source` e `/` final) → 409; mesmo (source, external_id) → 409
- [x] [CF-04] Applications: criar, obter, listar — Testes: nasce com DISCOVERED e histórico inicial; filtros `status`/`job_id`
- [x] [CF-05] Applications: mudar status com histórico — Testes: POST status grava (from,to,note); transição livre (inclusive voltar); `applied_at` preenchido ao entrar em APPLIED; histórico ordenado
- [x] [CI-03] Applications inválidas — Testes: status inexistente → 422; job inexistente → 404; segunda application do mesmo job → 409; duas criações concorrentes (threads) → exatamente 1×201 e 1×409
- [x] [CF-06] Excluir Application — Testes: apaga histórico e desvincula documentos sem apagá-los
- [x] [CI-04] Excluir Job com Application → 409 e job preservado
- [x] [CF-07] Profile: GET vazio e PUT upsert — Testes: GET sem perfil retorna 404 (ou objeto vazio padronizado, ver CI-05); PUT cria e PUT seguinte atualiza o mesmo registro; skills como lista
- [x] [CI-05] Profile inválido — Testes: anos de experiência negativos, work_model inválido → 422; segundo registro nunca é criado
- [x] [CF-08] Documents: upload, listar, obter, baixar, renomear/reclassificar — Testes: upload de pdf válido grava arquivo em diretório configurado com nome UUID; download devolve os mesmos bytes; vínculo opcional com application
- [x] [CI-06] Documents inválidos — Testes: extensão não permitida → 415/422; > limite → 413 e nenhum arquivo gravado; nome com `../` é sanitizado; application_id inexistente → 404; arquivo vazio → 422
- [x] [CF-09] Documents: excluir — Testes: remove arquivo do disco e registro; arquivo ausente no disco não quebra a exclusão
- [x] [CF-10] Settings: GET/PUT por chave — Testes: PUT cria/atualiza; GET lista; valor JSON arbitrário pequeno
- [x] [CI-07] Settings inválidos — Testes: chave vazia/longa/caracteres inválidos → 422; payload > limite → 422
- [x] [CI-08] Erros padronizados — Testes: 404/409/422 seguem o formato `{"detail","code"}`; exceção inesperada → 500 sem vazar stack trace
- [x] [DOC-01] README do backend (como criar venv, rodar, testar, migrar) e relatório de cobertura final — Teste: suíte completa verde, sem regressão no frontend (nenhum arquivo de `src/` alterado)

## Critérios de saída
Todos os testes passando; cobertura do backend reportada; `uvicorn app.main:app` sobe e `/docs` lista os endpoints; nenhuma alteração em `src/`; nenhum valor de salário em arquivos versionados; Fase 3 não iniciada.
