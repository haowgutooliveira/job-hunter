# Spec: Fase 3 — Integração Frontend/Backend
Data: 2026-11-29

## Contexto
Conforme o CLAUDE.md, a Fase 3 conecta a interface (Fase 1, dados mock) à API FastAPI (Fase 2), cria a camada de serviço e o estado compartilhado. Fora de escopo: busca em Greenhouse/Lever/Ashby (Fase 4), scoring real (Fase 5), Gmail (Fase 7), IA (Fase 8), novos endpoints/campos no backend.

## Fluxo do usuário
1. **Vagas:** abre `/jobs`, vê as vagas do banco (filtros por fonte/modelo/empresa/busca → query params da API, paginação). Clica em "Adicionar vaga manualmente", preenche o formulário; duplicata (409) e campos inválidos (422) aparecem no formulário.
2. **Shortlist:** na vaga, "Adicionar à shortlist" cria a Application e a move para SHORTLISTED. Vaga já com candidatura mostra o chip de status.
3. **Candidaturas:** kanban/tabela com as Applications reais; mover status é otimista com rollback, snackbar com "Desfazer" e confirmação em REJECTED/WITHDRAWN. Painel lateral mostra o histórico de status.
4. **Perfil:** GET/PUT `/api/profile`, incluindo pretensão salarial (somente via API/banco).
5. **Documentos:** upload (pdf/docx/md/txt), listar, baixar, renomear/reclassificar, excluir (com confirmação).
6. **Configurações:** GET/PUT `/api/settings`.
7. **Dashboard:** KPIs e gráfico de pipeline derivados de Applications reais.
8. Gmail, Follow-ups e Scoring continuam com mock (sem backend ainda).

## Decisões de design
- **Escopo:** núcleo — Jobs, Applications (+ histórico), Profile, Documents, Settings, Dashboard. Sem alterar o backend.
- **Lacunas:** o front se adapta ao backend. Tipos em `src/types/jobhunter.ts` passam a espelhar os schemas da API (enums em MAIÚSCULAS, `id` numérico). Senioridade e score/criteria saem das telas conectadas (exibir "Não avaliado" até a Fase 5). Telas que seguem em mock mantêm seus tipos mock isolados.
- **Camada de API:** `src/api/{jobs,applications,profile,documents,settings}.ts` + cliente axios dedicado (`baseURL = VITE_API_BASE_URL`, sem token/interceptor 401 do template). Chamadas só nessa camada; nunca em componentes.
- **Estado:** Pinia por módulo (`jobsStore`, `applicationsStore`, `profileStore`). Documents e Settings usam estado local da view. Lógica de negócio (mapeamento API↔UI, filtros, KPIs, mapeamento de erros) em `src/domain/`.
- **Dev:** sem proxy; CORS do backend já libera `http://localhost:5173`. README/QUICKSTART documentam subir backend e frontend.
- **API offline/erro de rede:** estado de erro com `role="alert"` e "Tentar novamente" (PageState). **Sem fallback para mock.**
- **Status otimista:** move o card imediatamente, chama `POST /api/applications/{id}/status`; falha → rollback + snackbar de erro. "Desfazer" = novo POST com o status anterior.
- **Concorrência:** botões ficam em loading/disabled durante a chamada (evita duplo envio); 409 vira mensagem amigável ("Já existe candidatura para esta vaga" / "Vaga duplicada") e o item é recarregado.
- **Erros:** 422 → erros por campo no formulário; 409/413/415/404/500 → snackbar em pt-BR via mapeador único em `src/domain/apiErrors.ts` (usa `{detail, code}`).
- **Confirmações:** diálogo antes de excluir vaga, candidatura e documento.
- **Salário:** localStorage deixa de ser usado; valor trafega só via `/api/profile`. Nenhum valor real em código, mocks, testes, fixtures, docs ou specs — testes usam valor sintético genérico. Remover `salaryStore.ts` e migrar seus testes.
- **UI:** painel denso da Fase 1; reusar `components/shared` (PageState, UiParentCard…). O projeto não tem kit `components/base/` nem Storybook (decisão da Fase 1 mantida): não criar o kit nesta fase; formulário de vaga e painel de histórico nascem como componentes próprios da feature.
- **Testes:** Vitest com `vi.mock('@/api/...')` para views/stores; módulos `api` testados com axios mockado (URL, método, payload). Sem MSW, sem novas dependências.
- **Branch:** `feat/fase-3-integracao-frontend-backend`.

## Tarefas (fatiadas em TDD)
- [ ] [INF-01] Cliente axios da API + tipos espelhando o backend + `apiErrors` — Testes: baseURL vem de `VITE_API_BASE_URL`; sem header Authorization; `{detail,code}` e 422 por campo mapeados para mensagem pt-BR
- [ ] [CF-01] API `jobs` + `jobsStore` (listar com filtros/paginação, criar, obter, excluir) — Testes: URLs/params/payload corretos; store atualiza lista e total
- [ ] [CF-02] JobsView conectada (lista real, filtros → query params, estados) — Testes: renderiza vagas da API; filtros chamam API com params; botão "Buscar vagas" segue desabilitado
- [ ] [CF-03] Formulário "Adicionar vaga manualmente" — Testes: POST com payload válido, fecha, snackbar e recarrega lista; botão desabilitado durante envio
- [ ] [CI-01] Vaga inválida/duplicada — Testes: 422 mostra erro no campo; 409 mostra "vaga duplicada" sem fechar o formulário
- [ ] [CF-04] API `applications` + `applicationsStore` (listar, criar, mudar status, histórico, excluir) — Testes: URLs/payload; mudança de status atualiza store
- [ ] [CF-05] "Adicionar à shortlist" — Testes: cria Application e muda para SHORTLISTED; vaga com candidatura mostra chip
- [ ] [CF-06] ApplicationsView/Shortlist com dados reais, status otimista, histórico em painel lateral, Desfazer — Testes: 11 colunas; mover chama POST; histórico ordenado exibido
- [ ] [CI-02] Falha ao mover status — Testes: rollback do card e snackbar de erro
- [ ] [CI-03] Candidatura duplicada (409) e duplo clique — Testes: mensagem amigável + recarrega; segunda chamada bloqueada enquanto a primeira está em andamento
- [ ] [CF-07] Excluir vaga/candidatura com confirmação — Testes: diálogo exige confirmação; vaga com candidatura (409) mostra mensagem e mantém o item
- [ ] [CF-08] API `profile` + `profileStore` + ProfileView (GET/PUT, salário via API) — Testes: PUT envia o payload; salário não toca o localStorage; perfil inexistente mostra formulário vazio
- [ ] [CI-04] Perfil inválido — Testes: 422 por campo (ex.: anos de experiência negativos)
- [ ] [CF-09] API `documents` + DocumentsView (upload multipart, listar, baixar, renomear, excluir com confirmação) — Testes: FormData correto; lista da API; exclusão com confirmação
- [ ] [CI-05] Documento inválido — Testes: 413 e 415 mostram mensagem específica; arquivo vazio bloqueado antes do envio
- [ ] [CF-10] API `settings` + SettingView (listar, salvar por chave) — Testes: PUT por chave; estados de loading/erro
- [ ] [CF-11] Dashboard com KPIs/pipeline derivados das Applications reais — Testes: contagem por status soma o total; estado vazio sem candidaturas
- [ ] [CI-06] API offline em cada tela conectada — Testes: erro de rede mostra alerta + "Tentar novamente" que refaz a chamada; sem fallback para mock
- [ ] [CI-07] Guardas — Testes: nenhuma tela conectada importa `src/data/mock`; varredura anti-vazamento de salário/contatos continua verde; Gmail/Follow-ups/Scoring seguem funcionando com mock
- [ ] [DOC-01] README/QUICKSTART (como subir backend + frontend) e relatório final — Verificação: `yarn typecheck`, `yarn lint`, `yarn build`, `yarn test:unit` e `pytest` verdes; conferência manual no navegador contra o backend real

## Critérios de saída
Todos os testes do front e do backend passando; typecheck/lint/build verdes; telas do núcleo funcionando contra a API real; nenhum fallback mock nas telas conectadas; nenhum valor de salário em arquivos versionados; backend inalterado; Fase 4 não iniciada.
