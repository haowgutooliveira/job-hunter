# JobHunter

Plataforma local para busca de vagas e gestão de candidaturas: descobrir oportunidades, avaliar compatibilidade, organizar o pipeline e acompanhar comunicações de recrutamento. Tudo é iniciado manualmente por você; nenhuma candidatura ou e-mail é enviado sem aprovação.

> **Status: Fase 4 (entrada de vagas para o mercado brasileiro).** Importe vagas colando o texto ou o link (LinkedIn, Gupy, Indeed, Pandapé, Catho, InfoJobs, Vagas.com e outros), com detecção de duplicatas. Vagas, Lista de interesse, Candidaturas, Painel, Perfil, Documentos e Configurações usam a API real. Gmail, Follow-ups e Pontuação seguem com dados mock até suas fases. Veja `docs/specs/` e o `CLAUDE.md` para as próximas fases.

## O que já existe

- Painel, Vagas, Pontuação (breakdown determinístico de 100 pontos), Lista de interesse, Candidaturas (kanban e tabela com 11 status), Gmail (somente leitura), Follow-ups, Perfil, Documentos e Configurações, todos em pt-BR.
- Mover status pelo menu (também por teclado), com "Desfazer" e confirmação para Recusada/Desistência.
- Vagas adicionadas manualmente, candidaturas com histórico de status, upload de documentos e perfil, tudo persistido no SQLite local.
- Pretensão salarial no Perfil: fica **apenas no banco SQLite local** (via API), nunca em arquivos versionados.

## Entrada de vagas (Fase 4)

1. Em **Vagas → Importar vaga**, use a aba **Colar texto** (cole o texto da vaga e, se quiser, o link) ou **Por URL** (cole só o link).
2. A extração roda no seu computador, sem acessar nenhum site e sem IA: cargo, empresa, local, modelo, faixa salarial, fonte e link limpo (sem rastreio). Campos não encontrados ficam destacados para você preencher.
3. Revise o formulário e salve. Se já existir vaga com o mesmo link/ID, o salvamento é bloqueado; se houver vaga parecida (mesma empresa e cargo), o app avisa e pergunta "Salvar mesmo assim". Nada é salvo sem a sua confirmação.
4. Pelos alertas de vagas do Gmail, use a skill `/jobhunter-caixa-de-entrada` no Claude: ela lê o e-mail (somente leitura), checa duplicatas e cadastra vagas pela API local com a sua aprovação. O app não tem login no Gmail nem lê e-mail sozinho.

Não há scraping nem busca automática. Endpoints: `POST /api/jobs/parse`, `POST /api/jobs/check-duplicates`, `GET /api/applications/processed-refs`. Rode `alembic upgrade head` para atualizar o banco.

## Rodando o app (backend + frontend)

Suba o backend (abaixo) e, em outro terminal, o frontend. O front lê `VITE_API_BASE_URL` (padrão `http://localhost:8010`).

```bash
yarn install
yarn dev   # http://localhost:5180
```

Se o backend estiver fora do ar, as telas conectadas mostram um alerta com "Tentar novamente" (sem dados mock).

## Backend (Fase 2)

API REST local em `backend/` com Jobs, Candidaturas (com histórico de status), Perfil, Documentos (upload local) e Configurações. A pretensão salarial do Perfil fica apenas no banco SQLite local.

```bash
cd backend
python3 -m venv .venv
.venv/bin/pip install -r requirements-dev.txt
.venv/bin/alembic upgrade head
.venv/bin/uvicorn app.main:app --host 127.0.0.1 --port 8010
```

Documentação interativa em http://127.0.0.1:8010/docs. Variáveis de ambiente em `.env.example` (novas: `DOCUMENTS_DIR`, `MAX_UPLOAD_MB`, `CORS_ORIGINS`). Detalhes e testes em [backend/README.md](./backend/README.md).

O frontend é baseado no template [Vue Material Admin](https://github.com/tookit/vue-material-admin) (MIT), com Vue 3, Vuetify 3, Vite, TypeScript e Pinia. O restante deste README descreve a base do template.

English | [简体中文](./README.zh-CN.md)

## Discord Channel

[Join our Discord](https://discord.gg/7f6TVx)

## Demo

- [Vuetify 2 version](https://v2.isocked.com/#/auth/login)
- [Vuetify 3 version](https://vma.isocked.com/#/auth/login)

## Preview

![Preview](https://vma.isocked.com/vma_preview.webp)

## Documentation

- 🚀 [Quick Start Guide](./QUICKSTART.md) - Get started in minutes!d
- 📖 [Official Documentation](http://doc.isocked.com/)
- 📝 [Changelog](./CHANGELOG.md)

## Project Structure

```bash
├── src/
│   ├── api/              # API service layer
│   ├── components/       # Reusable Vue components
│   ├── composables/      # Vue composables (DRY utilities)
│   ├── layouts/          # Layout components
│   ├── plugins/          # Plugin configurations
│   │   ├── vuetify/      # Vuetify setup & theme
│   │   ├── i18n/         # Internationalization
│   │   └── msw/          # Mock Service Worker
│   ├── router/           # Vue Router configuration
│   ├── store/            # Pinia state management
│   ├── types/            # TypeScript type definitions
│   ├── utils/            # Utility functions
│   ├── views/            # Page components
│   ├── scss/             # Global styles
│   ├── App.vue           # Root component
│   └── main.ts           # Application entry point
├── public/               # Static assets
├── dist/                 # Production build output
└── vite.config.ts        # Vite configuration
```

## Getting Started

### Prerequisites

- Node.js 18+ and Yarn (or npm)

### Installation

```bash
# Install dependencies
yarn install
```

### Development

```bash
# Start development server with hot-reload
yarn dev
```

The application will be available at `http://localhost:9527`

### Production Build

```bash
# Type-check and build for production
yarn build

# Preview production build locally
yarn preview
```

### Code Quality

```bash
# Run TypeScript type checking
yarn typecheck

# Lint (ESLint 9, flat config)
yarn lint

# Unit and component tests (Vitest)
yarn test:unit
```

### Environment

Copie `.env.example` para `.env` (ignorado pelo git). A URL da API usa `VITE_API_BASE_URL`; nunca versione credenciais.

## Configuration

### Vite Configuration

See [Vite Configuration Reference](https://vitejs.dev/config/)

### Vuetify Customization

Theme and component defaults can be customized in:
- `src/plugins/vuetify/theme.ts` - Color schemes and design tokens
- `src/plugins/vuetify/defaults.ts` - Component default props


## Tech Stack

- **Framework**: [Vue 3](https://vuejs.org/) - Progressive JavaScript framework
- **UI Library**: [Vuetify 3](https://vuetifyjs.com/) - Material Design component framework
- **Build Tool**: [Vite](https://vitejs.dev/) - Next generation frontend tooling
- **State Management**: [Pinia](https://pinia.vuejs.org/) - Intuitive store for Vue
- **Routing**: [Vue Router 4](https://router.vuejs.org/) - Official router for Vue.js
- **Language**: [TypeScript](https://www.typescriptlang.org/) - JavaScript with syntax for types
- **Icons**: [Material Design Icons](https://materialdesignicons.com/)
- **Charts**: [ApexCharts](https://apexcharts.com/) - Modern charting library
- **Calendar**: [FullCalendar](https://fullcalendar.io/) - Full-sized calendar component
- **Styling**: [SASS](https://sass-lang.com/) - CSS preprocessor

## Browser Support

Modern browsers and Internet Explorer 11+ (with polyfills)

| [<img src="https://raw.githubusercontent.com/alrra/browser-logos/master/src/edge/edge_48x48.png" alt="Edge" width="24px" height="24px" />](http://godban.github.io/browsers-support-badges/)<br/>Edge | [<img src="https://raw.githubusercontent.com/alrra/browser-logos/master/src/firefox/firefox_48x48.png" alt="Firefox" width="24px" height="24px" />](http://godban.github.io/browsers-support-badges/)<br/>Firefox | [<img src="https://raw.githubusercontent.com/alrra/browser-logos/master/src/chrome/chrome_48x48.png" alt="Chrome" width="24px" height="24px" />](http://godban.github.io/browsers-support-badges/)<br/>Chrome | [<img src="https://raw.githubusercontent.com/alrra/browser-logos/master/src/safari/safari_48x48.png" alt="Safari" width="24px" height="24px" />](http://godban.github.io/browsers-support-badges/)<br/>Safari |
| --------- | --------- | --------- | --------- |
| last 2 versions | last 2 versions | last 2 versions | last 2 versions |

## Star History

[![Star History Chart](https://api.star-history.com/svg?repos=tookit/vue-material-admin&type=Date)](https://star-history.com/#tookit/vue-material-admin&Date)

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## Support

If you find this project useful, you can support the author:

- [PayPal](https://www.paypal.me/tookit)
- [Buy Me a Coffee](https://www.buymeacoffee.com/tookit)

<a href="https://www.buymeacoffee.com/tookit" target="_blank">
  <img src="https://www.buymeacoffee.com/assets/img/custom_images/orange_img.png" alt="Buy Me A Coffee" style="height: auto !important;width: auto !important;" >
</a>

## License

[MIT](https://github.com/tookit/vue-material-admin/blob/master/LICENSE)

Copyright (c) 2025 Tookit
