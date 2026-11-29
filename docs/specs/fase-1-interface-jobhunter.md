# Spec: Fase 1 — Interface JobHunter
Data: 2026-11-29

## Contexto
Adaptar o template Vue Material Admin (sem reconstruí-lo) para o JobHunter: branding, navegação, dashboard e páginas principais com dados mock locais. Sem backend, sem integrações, sem scoring real (Fases 2 a 5).

## Decisões de design
- Idioma da UI: pt-BR (novo locale `ptBR.json` em `src/plugins/i18n/locales`; en mantido).
- Login removido por ora (app local, usuário único). Remover o guard `/api/me` do router e as rotas de auth do menu; login poderá voltar no futuro.
- Branch: `feat/fase-1-interface-jobhunter`, criada a partir da branch atual.
- Estilo: painel denso e profissional, só tema claro (ajuste de paleta em `theme/LightTheme.ts`). *Padrão adotado; confirmar.*
- Estados por página: loading (skeleton), vazio, erro (retry) e sucesso (snackbar). *Padrão adotado; confirmar.*
- Applications: kanban por status (sem drag-and-drop) com toggle para tabela.
- Job Discovery: lista mock com filtros; botão "Buscar vagas" desabilitado com tooltip "Disponível na Fase 4".
- Mocks: cargos, skills e experiências reais do currículo, **sem** telefone, endereço ou e-mail. Perfil-alvo: Partner Marketing / Alliances, Growth, Product Marketing / GTM; senioridade Senior e Coordenador; modelos remoto, híbrido e presencial (SP).
- **Pretensão salarial nunca vai para o git.** Nenhum valor ou faixa em código, mocks, testes, specs ou docs. O campo existe na UI (Profile/Settings) como entrada em runtime, persistida só em localStorage do navegador (depois, em SQLite ignorado). Mocks e testes usam "Não informado" ou valores claramente fictícios. `.gitignore` já cobre `data/*.db` e agora `data/*.local.json`.
- `.env` versionado: `git rm --cached .env` (autorizado), mantendo o arquivo local e ignorado.
- Rotas (hash history): `/` Dashboard, `/jobs`, `/scoring`, `/shortlist`, `/applications`, `/gmail`, `/followups`, `/profile`, `/documents`, `/settings`.
- Menu definido em módulo de configuração (`src/config/navigation.ts`), fora do componente. Lógica de negócio fora dos `.vue`.
- Branding: trocar "Materiv" em `package.json`, `index.html`, `AppSidebar.vue`, `Logo`; adicionar `LICENSE` MIT (Tookit) do template; nunca usar "JobHunter OS".
- Sem novas dependências de runtime. Dev: `vitest`, `@vue/test-utils`, `jsdom`. Gerenciador: Yarn (respeitar `yarn.lock`).
- Kit/Storybook: o projeto não tem `components/base/` nem Storybook; reaproveitar `components/shared/` (UiParentCard, WidgetCard etc.) e não criar o kit nesta fase (decisão a confirmar).

## Tarefas (fatiadas em TDD)
- [ ] [INF-01] Bootstrap Vitest (config jsdom, scripts `test:unit`) — Testes: suíte roda e um teste de fumaça passa
- [x] [CF-01] Branding JobHunter — Testes: sem "Materiv" nem "JobHunter OS" em `package.json`, `index.html` e sidebar; título do documento é JobHunter
- [x] [CF-02] Config de navegação + sidebar com as 10 rotas e subheaders — Testes: lista de itens tem 10 rotas, todas existem no router, títulos em pt-BR
- [ ] [CF-03] Remoção do login/guard — Testes: navegar para `/` não chama `/api/me` nem redireciona para Login
- [ ] [CF-04] Dashboard com KPIs, gráfico de pipeline e follow-ups (mock) — Testes: renderiza KPIs a partir dos dados mock; contagem por status soma o total (domínio e mocks prontos; falta a view)
- [ ] [CF-05] Job Discovery (lista, filtros, botão desabilitado) — Testes: filtros por fonte/modelo/senioridade; botão desabilitado com tooltip
- [ ] [CF-06] Scoring (breakdown dos 6 pesos, máx. 100, desconhecido não penaliza) — Testes: soma dos pesos = 100; item "desconhecido" exibido como não avaliado
- [ ] [CF-07] Shortlist e Applications (kanban + tabela, 11 status) — Testes: 11 colunas na ordem do CLAUDE.md; toggle alterna a visão
- [ ] [CF-08] Gmail, Follow-ups, Profile, Documents, Settings (páginas mock, Gmail só leitura) — Testes: cada rota renderiza; Gmail sem ação de envio
- [ ] [CF-09] Campo de pretensão salarial só em localStorage — Testes: salvar grava só no localStorage; mocks e fixtures não contêm valor salarial
- [x] [CI-01] Estado de loading — Testes: skeleton visível enquanto os dados carregam
- [x] [CI-02] Estado vazio — Testes: mensagem e ação quando a lista está vazia
- [x] [CI-03] Estado de erro — Testes: alerta e botão "Tentar novamente" refazem o carregamento
- [ ] [CI-04] Rota inexistente — Testes: cai na página NotFound
- [ ] [CI-05] localStorage indisponível — Testes: o app renderiza e o campo salarial não quebra
- [x] [CI-06] Guarda anti-vazamento — Testes: varredura dos arquivos versionados não encontra valor salarial nem contatos pessoais
- [ ] [GIT-01] `git rm --cached .env` e unificar `VITE_API_URL`/`VITE_API_BASE_URL` — Verificação: `git ls-files .env` vazio
- [ ] [FIM] `yarn typecheck`, `yarn lint`, `yarn build`, `yarn test:unit` verdes e conferência visual no navegador

## Fatias de UX (plano aprovado em `ux-fase-1-jobhunter.md`)
- [x] [UX-01] `lang="pt-BR"`, título JobHunter, skip link e landmarks — Testes: `index.html` com lang pt-BR; layout tem link "Pular para o conteúdo" apontando para `main`
- [x] [UX-02] Menu em 5 grupos com `aria-label` e botão de recolher rotulado — Testes: `nav` com aria-label; botão com nome acessível
- [x] [UX-03] Status em 4 fases com chip texto+ícone — Testes: 11 status mapeados para rótulo pt-BR, ícone e fase
- [x] [UX-04] Estados com `role` correto (status/alert) — Testes: erro usa `role="alert"`, loading `aria-busy`
- [ ] [UX-05] Kanban operável por teclado, snackbar com "Desfazer" e confirmação em REJECTED/WITHDRAWN — Testes: mover status por menu; desfazer restaura; confirmação exigida
- [ ] [UX-06] Contraste e alvos ≥ 24px na paleta — Testes: razão de contraste calculada ≥ 4.5:1 para texto primário
Nota: testes de componente usam `@vue/test-utils` (sem Testing Library, para não somar dependências).
