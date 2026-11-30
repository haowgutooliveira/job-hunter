# JobHunter

## Product Overview

JobHunter is a local-first professional job search and application management platform.

Its purpose is to help the user discover relevant job opportunities, evaluate compatibility, organize applications, prepare professional materials and monitor recruitment communications.

The application must provide a clean, professional and efficient user experience.

The user controls all searches, decisions and external actions through the interface.

## Architecture

Monorepo with separate frontend and backend.

### Frontend
- Vue 3
- Vuetify 3
- Vite
- TypeScript
- Pinia
- Vue Router
- Vue Material Admin template

**IMPORTANT:**
Preserve the existing Vue Material Admin architecture, components, dependencies and conventions.

Do not rebuild the template.

Inspect the repository before modifying files.

### Backend
- Python
- FastAPI
- Pydantic
- SQLAlchemy
- SQLite
- Playwright only for permitted assisted browser automation

### Local Storage
- SQLite database
- Local resume storage
- Local document storage
- Environment variables for credentials

## Core Modules

1. Dashboard
2. Job Discovery
3. Job Scoring
4. Shortlist
5. Application Management
6. Gmail Intelligence
7. Professional Profile
8. Resume and Document Manager
9. Notifications and Follow-ups
10. Settings

## Product Rules

- All job imports and inbox reads must be manually initiated.
- No autonomous agents.
- No continuous background searches.
- No automatic application submissions.
- No automatic email sending.
- Human approval is required before external actions.
- Gmail integration starts with read-only permissions.
- AI is optional and only used when necessary.
- The application must work locally.

## Job Sources

Brazilian market sources have no usable public API (LinkedIn, Gupy, Indeed, Catho, InfoJobs/Pandapé, Vagas.com, company career sites). Jobs enter the system by assisted input, always under user control:
- Paste the job text or a job URL into the Import Job dialog (deterministic parsing, no site access, no AI)
- Manual form
- The `/jobhunter-caixa-de-entrada` Claude skill, which reads job alerts from Gmail (read-only) and registers jobs through the local API with user approval
- Optionally, reading a single public job page by URL on demand (only where allowed; never LinkedIn or Indeed)
- Other sources only through permitted official integrations

Supported source labels: LinkedIn, Gupy, Indeed, Catho, InfoJobs, Vagas.com, Pandapé, Workday, Greenhouse, Lever, Ashby, Manual, Other (jobs from e-mails may come from any of them).

Do not implement indiscriminate scraping.

Do not bypass CAPTCHAs, authentication restrictions or website protections.

## Job Scoring

Initial scoring must be deterministic.

Suggested weights:
- Skills compatibility: 30 points
- B2B SaaS experience: 20 points
- Seniority compatibility: 15 points
- Responsibilities compatibility: 15 points
- Compensation compatibility: 10 points
- Work model compatibility: 10 points

Maximum score: 100.

Unknown information must not automatically count as incompatibility.

Always show an explainable score breakdown.

Do not use an LLM for the initial scoring system.

## Application Status

Use these statuses:
- DISCOVERED
- SHORTLISTED
- PREPARING
- READY_TO_APPLY
- APPLIED
- IN_REVIEW
- INTERVIEW
- TEST
- OFFER
- REJECTED
- WITHDRAWN

## Token Efficiency

- Prefer deterministic code over AI calls.
- Never use an LLM for filtering, sorting or basic scoring.
- Cache AI analysis results.
- Do not resend unchanged job descriptions.
- Keep prompts short and task-specific.
- Do not read unrelated files.
- Avoid unnecessary dependencies.
- Avoid unnecessary abstractions.
- Implement one module at a time.

## Frontend Rules

- Preserve the existing template structure.
- Use Composition API and script setup.
- Reuse Vuetify components.
- Use Pinia only for shared state.
- Keep API calls in the API layer.
- Keep business logic outside Vue components.
- Maintain responsive layouts.

## Backend Rules

- Use a modular monolith architecture.
- Expose a REST API.
- Validate all inputs.
- Use SQLite.
- Keep integrations independent.
- Store documents locally.
- Never expose credentials to the frontend.

## Security

- Store credentials in environment variables.
- Never commit OAuth tokens.
- Use minimum OAuth permissions.
- Never submit applications without explicit approval.
- Never send emails without explicit approval.

## Development Workflow

1. Inspect before modifying.
2. Explain the implementation plan.
3. Implement only the requested phase.
4. Preserve existing functionality.
5. Run relevant tests.
6. Report changed files and test results.
7. Do not implement future phases without authorization.

## Branding

The application name is JobHunter.

Do not use the name JobHunter OS anywhere.

Use JobHunter consistently in the interface, documentation, metadata and project references.

## Development Phases

### Phase 0: Inspection and Preparation
Analyze template, dependencies, structure, license and current behavior. Create backend structure without unnecessarily altering the frontend.

### Phase 1: JobHunter Interface
Adapt dashboard, sidebar, navigation, cards, tables and main pages. No integrations yet.

### Phase 2: Backend and Database
Create FastAPI, SQLite, models, validations, endpoints and tests.

### Phase 3: Frontend/Backend Integration
Connect interface to API, create service layer and shared state.

### Phase 4: Job Entry (Brazil)
Assisted job entry: paste text or URL, source detection, canonical URL, duplicate detection and editable preview. Connector-based search was removed.

### Phase 5: Scoring and Pre-selection
Create compatibility scoring, filters, justifications and shortlist.

### Phase 6: Application Management
Create pipeline, history, documents and tracking for each opportunity.

### Phase 7: Gmail Intelligence
Gmail is read through the Claude skill only (read-only, no OAuth, tokens or credentials in the app). Recruitment e-mails update applications with user approval; only the Gmail thread ID is stored in the status history.

### Phase 8: Artificial Intelligence
Add Claude API for semantic job analysis, resume personalization and interview preparation. On demand only.
