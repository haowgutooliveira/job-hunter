# Spec: Fase 4 — Busca de Vagas (Greenhouse, Lever, Ashby)

> **SUBSTITUÍDA** por `docs/specs/entrada-de-vagas-brasil.md` (2026-11-29). A busca por conectores foi removida; a Fase 4 agora é a entrada assistida de vagas. Mantida apenas como histórico.
Data: 2026-11-29

## Contexto
Conforme o CLAUDE.md, a Fase 4 integra Greenhouse, Lever e Ashby (endpoints públicos de job board) com execução **manual**, normalização e deduplicação. Fora de escopo: scoring real (Fase 5), pipeline avançado (Fase 6), Gmail (Fase 7), IA (Fase 8). Sem scraping, sem bypass de proteções, sem buscas contínuas/background, sem candidatura automática.

## Fluxo do usuário
1. **Configurações → "Empresas monitoradas":** cadastra empresa (nome, fonte GREENHOUSE/LEVER/ASHBY, board token), edita, ativa/desativa e exclui (com confirmação).
2. **/jobs → "Buscar vagas"** (botão hoje desabilitado) abre um dialog com filtros: palavras-chave, localização, modelo de trabalho e seleção das empresas (padrão: todas as ativas). Sem empresas cadastradas → estado vazio que leva a Configurações.
3. Usuário clica "Buscar": loading ("Buscando em N empresas…"), botão desabilitado. O backend consulta cada empresa em sequência, filtra, normaliza e grava.
4. Dialog mostra o resumo por empresa (novas / atualizadas / ignoradas / erro) com "Tentar de novo" por empresa com erro. Ao fechar, a lista de vagas recarrega.
5. **Importar por URL:** no mesmo dialog (aba/ação "Importar por URL"), cola link de vaga de `boards.greenhouse.io`/`job-boards.greenhouse.io`, `jobs.lever.co` ou `jobs.ashbyhq.com`; o sistema detecta a fonte, busca a vaga na API pública e salva. Outros domínios continuam no formulário manual da Fase 3.

## Decisões de design
- **Escopo:** full-stack (backend + UI). Execução síncrona (`POST` espera e devolve resumo), sem workers/background.
- **Empresas monitoradas:** nova tabela `company_sources` (id, name, source, board_token, active, created_at, updated_at; único em `(source, board_token)`), migration Alembic `0002`, módulo `app/modules/company_sources` (models/schemas/service/router, CRUD em `/api/company-sources`). Validação: `source` ∈ {GREENHOUSE, LEVER, ASHBY}; token só `[A-Za-z0-9_-]`, 1–100 chars; nome obrigatório.
- **Conectores independentes** em `app/modules/job_search/connectors/{greenhouse,lever,ashby}.py`, cada um com `fetch_jobs(token, client) -> list[NormalizedJob]`. Endpoints públicos:
  - Greenhouse: `GET https://boards-api.greenhouse.io/v1/boards/{token}/jobs?content=true`
  - Lever: `GET https://api.lever.co/v0/postings/{token}?mode=json`
  - Ashby: `GET https://api.ashbyhq.com/posting-api/job-board/{token}?includeCompensation=true`
- **Normalização** (função pura, `NormalizedJob` → `JobCreate`): título, empresa (nome cadastrado), URL normalizada (`normalize_url`), `external_id` da fonte, localização, `work_model` (REMOTE/HYBRID/ONSITE inferido de campos estruturados da API e, na falta deles, de palavras no local; senão UNKNOWN), descrição em texto (HTML removido), `posted_at`, faixa salarial só quando a API fornecer (Ashby). Informação ausente fica nula/UNKNOWN, nunca descarta a vaga.
- **Filtros (determinísticos, sem LLM), aplicados antes de gravar:** palavras-chave (qualquer termo no título; case/acento-insensível), localização (substring), modelo de trabalho (UNKNOWN passa, pois desconhecido não é incompatível). Sem filtros → importa tudo do board.
- **Dedupe:** por `(source, external_id)` e por URL normalizada. Existente é **atualizada** (título/descrição/local/work_model/salário/posted_at); resultado informa novas/atualizadas/ignoradas (ignorada = sem mudança). Vaga que sumiu do board não é apagada. Vagas com `Application` nunca são removidas.
- **Falha parcial:** continua nas demais e reporta por empresa (`ok`/`error` + mensagem pt-BR amigável: não encontrada, rate limit, timeout, resposta inválida). Sem retry automático; "Tentar de novo" na UI reexecuta só aquela empresa. Timeout de 10 s por empresa; respostas inválidas/schema inesperado viram erro da empresa, não 500.
- **Concorrência:** lock em memória no processo; segunda busca enquanto uma roda → `409 {code: "SEARCH_IN_PROGRESS"}`. UI: botão em loading evita duplo envio; constraints únicas do banco seguem como segunda barreira. Lock sempre liberado em `finally`.
- **API nova:**
  - `POST /api/job-search/run` body `{company_source_ids?: int[], keywords?: string[], location?: string, work_model?: WorkModel}` → `{started_at, finished_at, totals:{new,updated,ignored,errors}, companies:[{company_source_id, name, status, new, updated, ignored, error?}]}`. 422 em payload inválido; 404 se id não existir; empresa inativa é pulada.
  - `POST /api/job-search/import-url` body `{url}` → `JobOut` (201 se nova, 200 se atualizada); 422 URL inválida/domínio não suportado; 404 vaga não encontrada no board; 502 `{code:"SOURCE_UNAVAILABLE"}` se a fonte falhar.
- **HTTP/testes:** `httpx` (já no projeto) vira dependência de runtime (hoje só em dev); conectores recebem o `httpx.Client` por injeção e os testes usam `httpx.MockTransport` — **sem respx e sem novas dependências**. Nenhum teste acessa a rede. User-Agent genérico "JobHunter/0.1", sem dados pessoais.
- **Frontend:** camada `src/api/{companySources,jobSearch}.ts` + tipos espelhando o backend; lógica (montagem de payload, resumo, mapeamento de erros) em `src/domain/`; `jobSearchStore`/`companySourcesStore` Pinia só para estado compartilhado (lista de empresas, resumo da última busca). Componentes da feature: `JobSearchDialog`, `JobSearchSummary`, `CompanySourcesPanel` (em Configurações), compondo `components/shared` (PageState etc.). Sem kit `base/`/Storybook (decisão da Fase 1 mantida). Estados: loading, vazio (sem empresas), resumo por empresa, erro global (`role="alert"` + "Tentar novamente", sem fallback mock). Erros mapeados em `src/domain/apiErrors.ts`.
- **Segurança/regras:** nenhuma credencial necessária (endpoints públicos); busca só por clique do usuário; nada é candidatado/enviado.
- **Branch:** `feat/fase-4-busca-de-vagas`.

## Tarefas (fatiadas em TDD)
- [x] [BE-01] Módulo `company_sources` (modelo + migration `0002` + CRUD `/api/company-sources`) — Testes: criar/listar/editar/ativar/desativar/excluir; 422 token/fonte inválidos; 409 duplicata `(source, token)`; 404 inexistente
- [x] [BE-02] Normalização pura (`NormalizedJob`, work_model, HTML→texto, URL) — Testes unitários: work_model por campo estruturado e por texto, UNKNOWN quando ausente, HTML removido, URL sem tracking, campos ausentes não derrubam
- [x] [BE-03] Conector Greenhouse — Testes (MockTransport): mapeia payload real de exemplo → NormalizedJob; lista vazia; 404 → erro "empresa/board não encontrado"; JSON inválido → erro tratado
- [x] [BE-04] Conector Lever — Testes: mapeamento (`createdAt` ms, `categories`, `workplaceType`); lista vazia; 404; JSON inválido
- [x] [BE-05] Conector Ashby — Testes: mapeamento (`isRemote`, `publishedAt`, compensação opcional); lista vazia; 404; JSON inválido
- [x] [BE-06] Filtros determinísticos — Testes: keywords (acento/caso), localização, work_model com UNKNOWN passando, combinações, sem filtros importa tudo
- [x] [CF-01] `POST /api/job-search/run` caminho feliz (várias empresas/fontes) — Testes: grava vagas normalizadas, totais corretos, filtros aplicados, só empresas selecionadas/ativas
- [x] [CF-02] Dedupe/atualização ao reexecutar — Testes: 2ª execução não duplica; mudança de título/descrição vira "atualizada"; sem mudança vira "ignorada"; vaga sumida não é apagada; vaga com Application preservada
- [x] [CF-03] `POST /api/job-search/import-url` — Testes: URL de cada ATS importa a vaga (201), reimportar atualiza (200), domínio não suportado 422, vaga inexistente 404, fonte fora 502
- [x] [CI-01] Falha parcial — Testes: uma empresa com timeout/404/rate limit (429)/JSON inválido → `status=error` com mensagem, demais gravadas, totais de erro corretos
- [x] [CI-02] Concorrência — Testes: segunda execução durante a primeira → 409 `SEARCH_IN_PROGRESS`; lock liberado após sucesso e após exceção
- [x] [CI-03] Validação de entrada — Testes: ids inexistentes 404, payload inválido 422, nenhuma empresa ativa → resposta vazia consistente (totais zero), sem rede real em nenhum teste
- [x] [FE-01] API `companySources`/`jobSearch` + tipos + mapeamento de erros — Testes (axios mockado): URL/método/payload; `SEARCH_IN_PROGRESS`/`SOURCE_UNAVAILABLE` → mensagens pt-BR
- [x] [FE-02] `CompanySourcesPanel` em Configurações — Testes: lista, cria, edita, ativa/desativa, exclui com confirmação; 409/422 no formulário; estado vazio/erro
- [x] [FE-03] `JobSearchDialog` — Testes: botão "Buscar vagas" habilitado; sem empresas → estado vazio com link para Configurações; envia payload com filtros/seleção; loading desabilita e mostra "Buscando em N empresas…"
- [x] [FE-04] `JobSearchSummary` + "Tentar de novo" — Testes: resumo por empresa (novas/atualizadas/ignoradas/erro); retry reenvia só aquela empresa; fechar recarrega a lista de vagas
- [x] [FE-05] Importar por URL no dialog — Testes: URL válida importa e atualiza lista; 422/404/502 mostram mensagem; erro global de rede com `role="alert"` e "Tentar novamente", sem fallback mock
- [x] [DOC-01] README/QUICKSTART da Fase 4 e checklist — Testes: n/a (gate final: suítes backend e frontend, typecheck/lint/build verdes)

## Critério de saída
Todos os testes backend e frontend passando; typecheck/lint/build verdes; busca manual funcionando contra a UI com conectores mockados em teste (nenhuma chamada de rede nos testes); nenhuma funcionalidade de Fases 5+ implementada.
