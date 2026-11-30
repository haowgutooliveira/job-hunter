# Spec: Novo escopo — entrada de vagas para o mercado brasileiro
Data: 2026-11-29

## Contexto
A Fase 4 entregou busca em Greenhouse/Lever/Ashby, mas essas plataformas têm pouca presença no mercado brasileiro. As vagas relevantes estão no LinkedIn, Gupy, Indeed, Catho, InfoJobs/Pandapé, Vagas.com e portais próprios, sem API pública utilizável (LinkedIn proíbe scraping/extensões; ver CLAUDE.md). O objetivo do produto é **conseguir emprego**: descobrir via alertas que o usuário já recebe, organizar candidaturas e acompanhar retornos. Esta feature substitui a arquitetura de conectores por **entrada assistida de vagas** (colar texto, URL, skill de Gmail) e redefine o roadmap.

Fora de escopo: scraping, extensões de navegador, OAuth do Gmail no app, scoring (Fase 5), pipeline avançado (Fase 6), IA (Fase 8).

## Fluxo do usuário
1. **Importar vaga (UI):** em /jobs, o botão "Importar vaga" (no lugar de "Buscar vagas") abre um dialog com as abas **Colar texto** e **Por URL**.
   - Colar texto: cola o texto da vaga (e opcionalmente a URL); clica "Extrair". O backend extrai cargo, empresa, local, modelo, faixa salarial, fonte e URL canônica, sem acessar nenhum site e sem IA.
   - Por URL: cola o link; o app detecta a fonte (LinkedIn, Gupy, Indeed, Pandapé, ATS), limpa rastreio, extrai o ID e abre o formulário só com URL/fonte (o usuário completa cargo e empresa).
2. **Preview editável:** o formulário (JobFormDialog) abre pré-preenchido; campos que faltaram ficam destacados. Nada é salvo sem confirmação.
3. **Possível duplicata:** se já existir vaga com a mesma URL/fonte+ID (bloqueia, 409) ou empresa + cargo equivalentes (aviso), o formulário lista as parecidas e pergunta "Salvar mesmo assim" ou "Cancelar". Nunca mescla sozinho.
4. **Skill `/jobhunter-caixa-de-entrada` (fora do repositório):** lê o Gmail (somente leitura), usa os endpoints locais para checar duplicatas, cadastrar vagas, criar candidaturas e mudar status, registrando o ID da thread do Gmail no histórico para não reprocessar e-mails.
5. **Formulário manual** continua como hoje.

## Decisões de design
- **Remover a Fase 4 inteira:** módulos `company_sources` e `job_search` (conectores, filtros, lock, rotas `/api/company-sources` e `/api/job-search/*`), UI de empresas monitoradas/busca, stores, API do front e seus testes. Migration `0003` derruba a tabela `company_sources` (downgrade a recria). Vagas já importadas permanecem. `httpx` volta a ser só dependência de dev (necessário ao TestClient).
- **Reaproveitar** o que é útil: `fold`, `html_to_text` e `infer_work_model` movem para `app/modules/jobs/parsing.py`.
- **Fontes (enum `JobSource`):** acrescenta `LINKEDIN, GUPY, INDEED, CATHO, INFOJOBS, VAGAS_COM, PANDAPE, WORKDAY`; mantém `GREENHOUSE, LEVER, ASHBY, MANUAL, OTHER` (e-mails podem trazer vagas desses ATS). Coluna `source` é `String(20)`: sem migration de dados.
- **Detecção de fonte/URL canônica** (`jobs/urls.py`, função pura, sem rede): LinkedIn → `https://www.linkedin.com/jobs/view/<id>` (ID de `/jobs/view/<id>` ou `currentJobId=`); Gupy `*.gupy.io/jobs/<id>`; Indeed `viewjob?jk=<id>`; Pandapé `/Detail/<id>`; boards Greenhouse/Lever/Ashby; demais hosts conhecidos (Catho, InfoJobs, Vagas.com, Workday) só mapeiam a fonte; host desconhecido → `OTHER`. Rastreio (`utm_*`, `trackingId`, `origin`, `refId`, etc.) removido.
- **Parser de texto** (`jobs/text_parser.py`, determinístico): rótulos (`Cargo:`, `Empresa:`, `Local:`), formato "Título / Empresa · Local" do LinkedIn, primeira linha curta como título, modelo (remoto/híbrido/presencial), faixa salarial "R$ X a R$ Y" (min ≤ max), URL no texto. Devolve campos + `missing: [...]`; nunca falha por campo ausente. Descrição = texto limpo (limite 50 mil caracteres, acima disso 422).
- **Duplicatas:** exato por `url` ou `(source, external_id)` → conflito; similar = empresa e cargo iguais após normalização (sem acento/caixa/pontuação, espaços colapsados). Resposta lista `exact` e `similar`.
- **API nova (sem gravar):**
  - `POST /api/jobs/parse` `{text?, url?}` (ao menos um) → `{title, company, location, work_model, salary_min, salary_max, salary_currency, url, source, external_id, description, missing[], duplicates:{exact, similar[]}}`.
  - `POST /api/jobs/check-duplicates` `{title?, company?, url?, source?, external_id?}` → `{exact, similar[]}` (usado pelo formulário e pela skill).
  - `GET /api/applications/processed-refs` → `{refs: [str]}`.
- **Histórico de status:** nova coluna opcional `external_ref` (String(200), indexada) em `status_history`; `StatusChange.external_ref` opcional; `HistoryOut` a devolve. Guarda **só o ID da thread**, nunca conteúdo de e-mail. Migration `0003` adiciona a coluna.
- **Gmail:** somente pela skill do Claude; sem OAuth, tokens ou credenciais no app. A skill (`~/.claude/skills/jobhunter-caixa-de-entrada/SKILL.md`) é atualizada para usar `check-duplicates`, `processed-refs` e `external_ref`, e já aponta para a porta 8010.
- **Frontend:** `JobImportDialog` (abas), `JobFormDialog` ganha `initial`, destaque de campos faltantes e bloco de duplicatas com "Salvar mesmo assim"; `JobsView` troca `search-jobs` por `import-job`; `API_SOURCE_LABELS` com as novas fontes (filtro por fonte as inclui). Lógica fora dos componentes (`src/domain/`), chamadas na camada `src/api/`. Estados: loading com botão desabilitado, preview editável, aviso de duplicata, erro de API offline (`role="alert"` + "Tentar novamente", sem fallback mock). Reusa `components/shared`; sem kit `base/`/Storybook (decisão da Fase 1 mantida).
- **Roadmap (CLAUDE.md):** Fase 4 = Entrada de vagas (colar/URL/fontes BR); Fase 5 = pontuação e pré-seleção; Fase 6 = pipeline de candidaturas; Fase 7 = Gmail pela skill (sem OAuth no app); Fase 8 = IA sob demanda. Job Sources passa a listar fontes do Brasil; remove "Greenhouse/Lever/Ashby como integrações iniciais". Regras de produto inalteradas (execução manual, sem auto-candidatura, sem e-mail automático).
- **Privacidade:** nenhum conteúdo de e-mail, pretensão salarial real ou dado pessoal em fixtures/specs/docs; testes usam textos sintéticos.
- **Pré-requisito de git (fora do TDD):** commitar e mergear primeiro a chore das portas (backend 8010, frontend 5180) em PR próprio; esta feature parte da `main` limpa.
- **Branch:** `feat/entrada-de-vagas-brasil`.

## Tarefas (fatiadas em TDD)
- [x] [GIT-00] Commitar e mergear a chore das portas (PR próprio) — Verificação: suítes backend e frontend verdes na main
- [x] [BE-01] Remover Fase 4 do backend + migration `0003` (drop `company_sources`) + `httpx` só em dev — Testes: `/api/company-sources` e `/api/job-search/*` retornam 404; `alembic upgrade head` e `downgrade -1` funcionam; suíte restante verde
- [x] [BE-02] Enum de fontes do Brasil — Testes: criar vaga com cada nova fonte (201); filtrar `?source=GUPY`; fonte inválida 422; vagas antigas intactas
- [x] [BE-03] Detecção de fonte e URL canônica (função pura) — Testes: LinkedIn (`/jobs/view` e `currentJobId`), Gupy, Indeed, Pandapé, ATS, host só-fonte, host desconhecido → OTHER, rastreio removido, esquema inválido → erro
- [x] [BE-04] Parser de texto de vaga — Testes: rótulos, formato LinkedIn, modelo, faixa salarial, URL no texto, `missing` correto, texto parcial não falha, HTML/entidades limpos
- [x] [BE-05] Detecção de duplicatas — Testes: exata por URL e por fonte+ID; similar por empresa+cargo (acento/caixa/pontuação); sem similares; vaga com Application também detectada
- [x] [BE-06] `POST /api/jobs/parse` e `POST /api/jobs/check-duplicates` — Testes: parse por texto, por URL e por ambos; duplicatas retornadas; nada é gravado; sem acesso à rede
- [x] [BE-07] `external_ref` no histórico + `GET /api/applications/processed-refs` — Testes: status com `external_ref` grava e aparece no histórico; lista de refs sem duplicados; ausente continua válido; ref > 200 chars → 422
- [x] [CI-01] Entradas inválidas — Testes: parse sem texto nem URL 422; texto > 50 mil caracteres 422; URL inválida 422; check-duplicates sem nenhum campo 422
- [x] [FE-01] Remover UI/API/stores/testes da Fase 4 — Testes: Configurações volta a mostrar só preferências; suíte do front verde sem os arquivos removidos
- [x] [FE-02] API `parseJobText`/`checkDuplicates`, tipos, labels das novas fontes, `apiErrors` — Testes (axios mockado): URL/método/payload; filtro de fonte lista as novas; 422 do parse vira mensagem pt-BR
- [x] [FE-03] `JobImportDialog` aba "Colar texto" — Testes: envia texto, loading com botão desabilitado (sem duplo envio), abre formulário pré-preenchido, erro offline com "Tentar novamente"
- [x] [FE-04] Aba "Por URL" — Testes: detecta fonte e abre o formulário só com URL/fonte; URL inválida mostra erro no campo
- [x] [FE-05] `JobFormDialog` com pré-preenchimento, campos faltantes destacados e duplicatas — Testes: `initial` preenche; faltantes sinalizados; similares listados; "Salvar mesmo assim" cria; "Cancelar" não cria; 409 exato bloqueia com mensagem
- [x] [FE-06] `JobsView`: botão "Importar vaga" — Testes: substitui "Buscar vagas"; salvar recarrega a lista; empty-hint atualizado
- [x] [BE-08] (opcional, após FE-06) Ler página pública por URL, sem IA — Decisão: só sob demanda do usuário, para Gupy e ATS (Greenhouse/Lever/Ashby) e outros hosts cujos testes mostrarem JSON-LD `JobPosting`; LinkedIn e Indeed ficam de fora (login/anti-bot; não contornar). Só http(s), bloqueia hosts locais/privados, timeout e tamanho máximo, fallback para URL+fonte se falhar. Testes: HTML de exemplo (sem rede real) extrai cargo/empresa/local/salário; página sem dados estruturados cai no fallback; host privado/localhost rejeitado; timeout/erro vira fallback sem 500; LinkedIn/Indeed nunca são acessados — Implementado no backend: `POST /api/jobs/parse` aceita `fetch: true` (padrão false) e devolve `page_status` (`not_requested|no_url|ok|no_data|unavailable|blocked_source|blocked_host`); lê só JSON-LD `JobPosting` via `urllib` (sem nova dependência); o texto colado tem prioridade. Botão/opção no frontend fica para uma fatia futura
- [x] [DOC-01] CLAUDE.md (Job Sources, fases, regras), READMEs, specs antigas marcadas como substituídas — Verificação: sem menções a Greenhouse/Lever/Ashby como busca; nenhuma menção a "JobHunter OS"
- [x] [SK-01] Atualizar a skill `/jobhunter-caixa-de-entrada` (fora do repositório) — Verificação manual com o usuário: usa `check-duplicates`, `processed-refs`, `external_ref` e a porta 8010 — Skill atualizada e fluxo validado por smoke test local (banco temporário); falta a execução real com o Gmail, a cargo do usuário

## Critério de saída
Backend e frontend com todos os testes passando; typecheck/build verdes; nenhum código ou dependência da busca por conectores restante; nenhuma chamada de rede nos testes; Fases 5+ não iniciadas.
