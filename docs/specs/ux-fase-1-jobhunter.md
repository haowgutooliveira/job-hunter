# Plano de UX — JobHunter (Fase 1)
Data: 2026-11-29
Complementa: `fase-1-interface-jobhunter.md`. Método: Norman (DOET), 10 heurísticas NN/G e WCAG 2.2 AA.

## Diagnóstico
A interface ainda não existe, então este plano combina o que o template já faz com o que precisa mudar. Usuário: uma pessoa (profissional sênior de Marketing/Parcerias), uso local e diário, tarefa principal: triar vagas, decidir e acompanhar candidaturas, sempre com aprovação humana antes de qualquer ação externa.

Problemas herdados do template (verificados no código):
- `index.html` com `lang="en"` e título "Materiv - Vue3 ... Template" (WCAG 3.1.1; branding).
- `AppSidebar.vue` com subheaders repetidos ("Form > Form", "Table > Table") e itens demo (Login, Register, Chat, Card), sem `aria-label` no menu (H2, H8, 4.1.2).
- Botão de recolher a sidebar só com ícone, sem rótulo acessível (1.1.1, 2.5.3).
- `DefaultLayout.vue` sem link "pular para o conteúdo" e sem landmark `main` explícito (2.4.1).
- Título da página vem de `t(route.name)`, o que quebra com nomes sem tradução (H4).
- Nenhum feedback de status em ações (H1) e nenhum teste de acessibilidade.

Scores previstos antes das correções: Norman: Problemático; NN/G: 6/10 violadas; WCAG: 4 critérios A e 4 AA.

## Princípios de UX para o JobHunter
1. **Aprovação humana visível (Norman: constraints, H3, H5).** Nenhuma ação externa (candidatura, e-mail) acontece sem confirmação explícita; botões de ação externa ficam separados e rotulados como tal. Na Fase 1 essas ações nem existem.
2. **Score sempre explicável (H1, H6).** Nota total acompanhada do breakdown dos 6 critérios; "desconhecido" aparece como "não avaliado" e não como zero.
3. **Estado sempre visível (Norman: discoverability).** Filtros ativos como chips removíveis, status da candidatura em chip com texto e cor, página atual marcada no menu.
4. **Cor nunca sozinha (1.4.1).** Todo status e score usa texto e ícone além da cor.
5. **Linguagem do usuário (H2).** pt-BR consistente: "Vagas", "Candidaturas", "Lista de interesse" (Shortlist), "Pontuação". Status exibem rótulo pt-BR, mantendo o código do CLAUDE.md internamente.
6. **Dados pessoais protegidos.** Pretensão salarial só em campo local, com aviso "fica apenas neste navegador" (H1, H10); nunca em mocks.

## Achados e melhorias (Camada 1 — Norman)
- **ALTO — Signifiers:** botão "Buscar vagas" desabilitado precisa explicar por quê. Tooltip "Disponível na Fase 4" aparece também com foco de teclado, e o texto fica visível sem hover (`aria-describedby`).
- **ALTO — Feedback/Gulf of Evaluation:** mudar status de candidatura mostra snackbar com "Desfazer" (também prevenção de slips).
- **ALTO — Modelo conceitual:** pipeline único com os 11 status agrupados em Descoberta (DISCOVERED, SHORTLISTED), Preparação (PREPARING, READY_TO_APPLY), Em andamento (APPLIED, IN_REVIEW, INTERVIEW, TEST) e Resultado (OFFER, REJECTED, WITHDRAWN).
- **MÉDIO — Mapeamento:** filtros acima da lista que controlam; contador "X de Y vagas" ao lado.
- **MÉDIO — Constraints:** transições para REJECTED/WITHDRAWN pedem confirmação; outras não.
- **MÉDIO — Discoverability:** estados vazios com a próxima ação sugerida ("Nenhuma vaga ainda. Use Buscar vagas quando disponível").
- **BAIXO — Slips:** ações de mover status não ficam coladas a ações destrutivas.

## Achados e melhorias (Camada 2 — NN/G)
- **H1:** skeleton em loading; snackbar de sucesso; erro com "Tentar novamente".
- **H2/H4:** menu com 10 itens em 5 grupos curtos (Visão geral, Vagas, Candidaturas, Comunicação, Perfil/Sistema), sem subheader repetido; um único padrão de card, tabela e chip.
- **H3:** "Desfazer" no snackbar; diálogos sempre com "Cancelar" e fechamento por Esc.
- **H5:** campos de perfil validados em tempo real (yup, já no template).
- **H6/H7:** filtros lembrados na sessão; atalho de teclado para busca na lista (opcional, só se couber).
- **H8:** remover itens demo do menu; Dashboard com no máximo 4 KPIs + 1 gráfico + 1 lista.
- **H9:** mensagens de erro em português que dizem o que houve e o que fazer.
- **H10:** ajuda contextual curta (ícone de informação com tooltip) no Scoring explicando os pesos.

## Achados e melhorias (Camada 3 — WCAG 2.2)
- **3.1.1 (A):** `lang="pt-BR"` e título "JobHunter".
- **2.4.1 (A):** link "Pular para o conteúdo" no `DefaultLayout.vue`; `VMain` como landmark principal; `nav` com `aria-label`.
- **1.3.1 (A):** um único h1 por página; tabelas com cabeçalhos semânticos; kanban como listas com título por coluna.
- **1.4.1 / 1.4.3 / 1.4.11 (A/AA):** chips de status com texto e ícone; contraste ≥ 4.5:1 no texto e ≥ 3:1 em bordas e ícones ao ajustar a paleta.
- **2.1.1 / 2.4.3 / 2.4.7 (A/AA):** tudo operável por teclado, kanban incluído (mover status via menu, sem depender de arrastar); foco sempre visível.
- **2.5.8 (AA):** alvos ≥ 24×24px, inclusive botões de ícone.
- **4.1.2 / 4.1.3:** `aria-label` nos botões só com ícone (recolher menu); snackbar e alertas com `role="status"`/`role="alert"`.
- **1.4.10 (AA):** sem scroll horizontal a 320px, exceto o kanban (que vira lista por status no mobile).
- **3.3.1 / 3.3.2 (A):** campos de formulário com rótulo visível e erro identificando o campo.
- **3.3.8 (AA):** não se aplica (sem login por ora).

## Escopo (entra na branch `feat/fase-1-interface-jobhunter`)
| # | Melhoria | Arquivos | Esforço | Impacto |
|---|---|---|---|---|
| 1 | `lang`, título e skip link, landmarks | `index.html`, `DefaultLayout.vue` | Baixo | Alto |
| 2 | Menu em 5 grupos com `aria-label` e botão de recolher rotulado | `AppSidebar.vue`, `config/navigation.ts` | Baixo | Alto |
| 3 | Padrão de estados (loading/vazio/erro/sucesso) com `role` correto | componentes compartilhados em `components/shared/` | Médio | Alto |
| 4 | Chips de status com texto e ícone, agrupados em 4 fases | `config/status.ts`, componente de chip | Baixo | Alto |
| 5 | Kanban operável por teclado + visão em tabela | `views/applications` | Médio | Alto |
| 6 | Snackbar com "Desfazer" e confirmação em REJECTED/WITHDRAWN | store de snackbar existente | Baixo | Médio |
| 7 | Breakdown do score com "não avaliado" e ajuda contextual | `views/scoring` | Médio | Alto |
| 8 | Contraste e alvos mínimos na paleta | `theme/LightTheme.ts` | Baixo | Médio |

Testes (Vitest + Testing Library do Vue) cobrem: `lang`, skip link, `aria-label`, roles de alerta, ordem dos status e ausência de dados pessoais. Fica fora desta fase: refinamento visual fino (cores, tipografia, ilustrações) e auditoria automatizada com axe (candidata a Fase 2 de UX).

## Como ficará
Você abre o JobHunter, vê no Dashboard o que precisa de atenção (follow-ups, vagas novas, entrevistas), filtra vagas com chips que mostram o estado atual, entende por que uma vaga tem 78 pontos pelo breakdown, move uma candidatura de status pelo kanban ou pelo teclado e pode desfazer o movimento. Nada externo acontece sem sua confirmação.
