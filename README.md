# BriefReady

<p align="center">
  <strong>Turn unclear client requests into clear, evidence-backed project scope.</strong>
  <br />
  A workspace for freelancers and small teams to understand requests, uncover gaps, prepare a brief, and keep scope changes visible.
</p>

<p align="center">
  <a href="https://briefready-a7ps.onrender.com"><strong>Open BriefReady</strong></a>
  ·
  <a href="https://briefready-api-lwfg.onrender.com/api/health">API health</a>
  ·
  <a href="AI_DISCLOSURE.md">AI & development disclosure</a>
</p>

<p align="center">
  <img alt="React" src="https://img.shields.io/badge/React-18-149ECA?logo=react&logoColor=white" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white" />
  <img alt="Vite" src="https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white" />
  <img alt="FastAPI" src="https://img.shields.io/badge/FastAPI-0.115-009688?logo=fastapi&logoColor=white" />
  <img alt="Supabase" src="https://img.shields.io/badge/Supabase-Auth%20%2B%20Postgres-3FCF8E?logo=supabase&logoColor=white" />
  <img alt="License" src="https://img.shields.io/badge/License-Not%20specified-lightgrey" />
</p>

---

## Why BriefReady?

A client message can sound straightforward while leaving important decisions unanswered:

- What exactly is included in “a modern website”?
- Which pages, features and user flows are expected?
- Who supplies content, images and brand assets?
- What does “finished” mean, and who approves the result?
- Is a new request an addition to the agreed scope or a replacement?

Missing answers can turn into rework, missed deadlines and difficult client conversations.

**BriefReady helps make those unknowns visible before work begins.** Paste a client request and turn it into a structured working brief with source evidence, open questions, draft tasks and a clearer view of potential scope risk.

> **Product principle:** Never turn an assumption into a confirmed requirement. Keep the client's original wording visible and make unresolved decisions explicit.

## What you can do

| Workspace capability | What it helps with |
| --- | --- |
| Request analysis | Break a pasted request into structured findings. |
| Evidence-linked findings | Separate **Confirmed**, **Unclear** and **Missing** information and retain source wording for findings. |
| Ambiguity review | Highlight vague language such as “modern”, “simple”, “ASAP” and “user-friendly”. |
| Uncertainty Radar | Summarise unclear wording, missing decisions and potential conflicts as visible counts. |
| Phrase-level evidence highlighting | Select a finding to highlight its exact evidence phrase in the original request. |
| Priority-based clarification message | Label questions Critical, Important or Optional and edit a client-ready message before copying. |
| Conflict and risk review | Surface possible contradictions and unresolved decisions involving scope, dates, budgets, page counts and platforms. |
| Clarification workflow | Prepare prioritised questions that can be reviewed and sent to a client; record answers in the workspace. |
| Editable project brief | Build and edit a draft brief while keeping unknown information marked for confirmation. |
| Project blueprint | Turn confirmed findings into draft tasks, acceptance-criteria prompts and milestones. |
| Scope baseline | Keep brief versions and record an approved scope baseline. |
| Scope comparison | Compare a later request with an approved brief to make potential changes easier to review. |
| Persistent workspace | Store project records in Supabase and restore workspace information after sign-in. |
| Export and print | Copy or download Markdown, or use the browser print dialog to save a printable PDF. |

## How it works

1. **Paste the request** — start with the client's email, message or project description.
2. **Review the evidence** — inspect what is explicitly stated, what is vague, and what is missing.
3. **Resolve open questions** — review the Uncertainty Radar, inspect highlighted evidence, and edit a prioritised clarification message before copying it to the client.
4. **Prepare the brief** — edit the draft, review the proposed tasks and refine milestones.
5. **Agree on a baseline** — review and record the scope version that the project will use as its reference.
6. **Compare later changes** — submit a new request against the approved brief and review possible scope differences.

The analysis is a starting point for a human review—not an automatic contract or a substitute for client approval.

## Analysis principles

BriefReady is designed around traceability and careful wording:

- **Confirmed:** a detail detected in the supplied request, accompanied by the matching source phrase.
- **Unclear:** wording that is present but needs a more precise definition.
- **Missing:** a decision or project detail that the request does not specify.
- **Potential conflict:** two or more statements that may not agree and need human review.
- **Draft task:** a planning prompt derived from a confirmed finding, not proof that the client has approved implementation details.

The deterministic extraction layer is authoritative for confirmed findings. Optional LLM review can suggest ambiguity observations and clarification questions, but an AI observation is accepted only when its evidence quote appears verbatim in the original request. If the configured providers are unavailable, the application can fall back to rule-based analysis.

## Technology

### Frontend
- React 18
- TypeScript
- Vite
- Lucide React
- Supabase JavaScript client

### Backend
- Python
- FastAPI
- Pydantic
- HTTPX
- Pytest

### Identity and data
- Supabase Auth for user authentication
- Supabase PostgreSQL for workspace data
- Row Level Security (RLS) for database access control
- SQL migrations tracked in `supabase/migrations/`

### Optional AI providers
- Groq — primary provider when configured
- Google Gemini — fallback provider when configured
- Deterministic rule-based analysis — fallback when AI providers are unavailable

AI provider credentials are used only by the backend and must never be exposed in frontend variables or committed to the repository.

## Architecture

```text
┌───────────────────────────────┐
│       React + TypeScript      │
│       Vite frontend           │
│                               │
│  Sign-in · Workspace · Brief  │
│  Findings · Questions · Tasks │
└───────────────┬───────────────┘
                │
       Supabase Auth session
                │
                ▼
┌───────────────────────────────┐
│          FastAPI API          │
│                               │
│  Token validation             │
│  Request analysis             │
│  Scope comparison             │
│  Optional AI ambiguity review │
└───────────────┬───────────────┘
                │
        Supabase Auth API
        Optional LLM providers
                │
                ▼
┌───────────────────────────────┐
│       Supabase platform       │
│                               │
│  Auth · PostgreSQL · RLS      │
│  Projects · Briefs · Tasks    │
│  Questions · Versions · Audit │
└───────────────────────────────┘
```

The frontend uses Supabase for authentication and workspace data. Protected backend endpoints validate the supplied Supabase access token against the Supabase Auth user endpoint; the backend does not trust a user ID supplied in the request body.

## Data model

The current schema contains these application tables:

| Table | Purpose |
| --- | --- |
| `profiles` | User profile information |
| `projects` | Project workspace records |
| `project_members` | Project membership and roles |
| `client_requests` | Original client request text |
| `analyses` | Structured analysis results |
| `briefs` | Editable project briefs |
| `brief_versions` | Version history for briefs |
| `clarification_questions` | Questions raised during review |
| `clarification_answers` | Recorded responses to questions |
| `project_tasks` | Project task and checklist records |
| `scope_approvals` | Approved scope baselines |
| `scope_comparisons` | Results of later scope comparisons |
| `audit_events` | Project activity records |

All application tables are configured with Row Level Security. Workspace roles are modelled as `owner`, `admin`, `editor`, `viewer` and `client`. Project-linked relationships use database constraints to help prevent records from being attached across unrelated projects.

Database changes are versioned as SQL files in `supabase/migrations/`.

## API reference

Base URL (deployed backend): `https://briefready-api-lwfg.onrender.com`

| Method | Endpoint | Authentication | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Health check for the API service |
| `POST` | `/api/analyze` | Supabase Bearer token | Analyse a client request |
| `POST` | `/api/compare-scope` | Supabase Bearer token | Compare an approved brief with a new request |

### Analyse a request

```http
POST /api/analyze
Authorization: Bearer <SUPABASE_ACCESS_TOKEN>
Content-Type: application/json
```

```json
{
  "request": "We need a five-page responsive website with a contact form..."
}
```

### Compare scope

```http
POST /api/compare-scope
Authorization: Bearer <SUPABASE_ACCESS_TOKEN>
Content-Type: application/json
```

```json
{
  "approved_brief": "The approved project brief text...",
  "new_request": "The client's updated request..."
}
```

Both request text fields are validated with a minimum length of 12 characters. The analysis request is limited to 12,000 characters; the approved brief comparison input supports up to 50,000 characters and the new request up to 12,000 characters.

## Run locally

### Prerequisites

- Node.js and npm
- Python 3.11 or later
- A Supabase project
- Optional: credentials for Groq and/or Gemini if you want LLM-assisted ambiguity review

### 1. Clone the repository

```bash
git clone https://github.com/kunalroy23042009/BriefReady.git
cd BriefReady
```

### 2. Configure Supabase

1. Create or select a Supabase project.
2. Apply the SQL migrations in `supabase/migrations/` in version order.
3. Configure the authentication providers and redirect URLs you intend to use.
4. Keep Row Level Security enabled on application tables.

Do not put a Supabase service-role or secret key in the frontend.

### 3. Configure and run the backend

```bash
cd backend
python -m venv .venv
```

Activate the virtual environment:

**Windows PowerShell**
```powershell
.\.venv\Scripts\Activate.ps1
```

**macOS / Linux**
```bash
source .venv/bin/activate
```

Install dependencies and configure the environment:

```bash
pip install -r requirements.txt
```

Copy `.env.example` to `.env` and fill in the values locally:

```env
SUPABASE_URL=https://YOUR-PROJECT-REF.supabase.co
SUPABASE_PUBLISHABLE_KEY=sb_publishable_your_key_here
ALLOWED_ORIGINS=http://localhost:5173
GROQ_API_KEY=
GEMINI_API_KEY=
```

Start the API:

```bash
uvicorn app.main:app --reload --port 8000
```

The local health endpoint is `http://localhost:8000/api/health`.

### 4. Configure and run the frontend

Open a second terminal:

```bash
cd frontend
npm install
```

Copy `.env.example` to `.env.local` and configure:

```env
VITE_API_URL=http://localhost:8000
VITE_SUPABASE_URL=https://YOUR-PROJECT-REF.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your_key_here
```

Start the development server:

```bash
npm run dev
```

Vite will print the local frontend URL (normally `http://localhost:5173`).

## Environment variables

| Variable | Used by | Required | Description |
| --- | --- | --- | --- |
| `VITE_API_URL` | Frontend | Yes | Base URL of the FastAPI backend |
| `VITE_SUPABASE_URL` | Frontend | Yes | Supabase project URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Frontend | Yes | Public/publishable Supabase key |
| `SUPABASE_URL` | Backend | Yes | Supabase project URL used for token validation |
| `SUPABASE_PUBLISHABLE_KEY` | Backend | Yes | Supabase key used with the Auth user endpoint |
| `ALLOWED_ORIGINS` | Backend | Yes | Comma-separated allowed frontend origins |
| `GROQ_API_KEY` | Backend | Optional | Groq provider credential |
| `GEMINI_API_KEY` | Backend | Optional | Gemini provider credential |

**Secret-handling rules**

- Never commit `.env`, `.env.local`, provider credentials, database passwords, access tokens or private keys.
- Never use a Supabase service-role or secret key in a `VITE_*` variable.
- Keep optional LLM provider keys in the backend environment only.
- Use the publishable key in the browser with RLS correctly configured; it is not a replacement for database policies.

## Testing and quality checks

Run the backend regression suite:

```bash
cd backend
PYTHONPATH=. pytest -q
```

Run the frontend TypeScript check and production build:

```bash
cd frontend
npm install
npm run build
```

GitHub Actions is configured to run backend tests and the frontend production build on pushes and pull requests to `main`.

Before treating a release as ready, also verify the deployed sign-in flow, protected API access, project creation, request analysis, saved brief and task restoration, and scope comparison in a real browser session.

## Deployment

The application is configured for deployment on Render with Supabase as its identity and database platform.

### Frontend — Render Static Site

- Root directory: `frontend`
- Build command: `npm install && npm run build`
- Publish directory: `dist`
- Configure the three `VITE_*` variables listed above.

### Backend — Render Web Service

- Root directory: `backend`
- Build command: `pip install -r requirements.txt`
- Start command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- Health check path: `/api/health`
- Configure the backend variables in the Render Environment page.

### Supabase Auth configuration

Configure the production site URL and the exact allowed redirect URLs in Supabase Auth. Enable the providers you plan to offer and configure their provider credentials in Supabase—not in the frontend source code.

For the complete deployment checklist, see [DEPLOYMENT.md](DEPLOYMENT.md).

## MVP implementation status

The current application includes the core proposal journey: pasted request analysis, Confirmed / Unclear / Missing findings, source phrase metadata, selectable evidence highlighting, an Uncertainty Radar, prioritised clarification questions, an editable client clarification message, an editable brief, checklist, Markdown download and browser print support. Authentication, cloud persistence, brief versions and scope comparison are additional workspace capabilities.

The Uncertainty Radar is a count-based summary of unresolved signals, not a statistical probability or validated risk prediction. Evidence highlighting displays the source span returned by the deterministic analyzer; it does not prove that the interpretation is semantically correct. Browser PDF output depends on the user's print dialog and browser.

## Responsible AI and project boundaries

BriefReady is a project-scoping assistant. It is not:

- a legal service, contract generator or legal opinion;
- a guaranteed estimate of project cost or delivery time;
- a substitute for a signed scope agreement or client approval;
- a fully automated project-management or delivery platform;
- proof that a requirement was removed simply because it is absent from a later message.

Scope comparison is text-based. Similarity or absence should not be interpreted as a legal change without human review. Suggested acceptance criteria and milestone exit criteria are prompts for discussion and must be confirmed by the client.

When AI review is enabled, request text is sent to the configured LLM provider. Do not submit confidential client material unless you have permission and have reviewed the provider's data-handling terms. See [AI_DISCLOSURE.md](AI_DISCLOSURE.md) for the project's AI and development disclosure.

## Repository map

```text
BriefReady/
├── backend/
│   ├── app/
│   │   ├── analyzer.py
│   │   ├── llm.py
│   │   └── main.py
│   ├── tests/
│   ├── .env.example
│   └── requirements.txt
├── frontend/
│   ├── src/
│   ├── .env.example
│   └── package.json
├── supabase/
│   └── migrations/
├── AI_DISCLOSURE.md
├── DEPLOYMENT.md
└── README.md
```

## Contributing

Issues and focused pull requests are welcome. For a useful report, include:

- what you expected to happen;
- what actually happened;
- clear reproduction steps;
- relevant browser or server error messages with secrets removed.

Please do not include client-confidential data, access tokens, API keys or passwords in issues.

## License

No license has been specified in this repository yet. Unless a license is added, the project should not be assumed to grant general permission to reuse, modify or redistribute its source code.

---

<p align="center">
  <strong>Make the scope clear before the work begins.</strong>
  <br />
  <a href="https://briefready-a7ps.onrender.com">Try BriefReady</a>
</p>
